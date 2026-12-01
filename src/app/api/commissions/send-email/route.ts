import { NextRequest, NextResponse } from 'next/server';
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user';
import { createEmailLog, getLiquidationForEmail, getUserPermissionsContext, insertCommissionAuditLog, listEmailLogs } from '@/lib/commissions-db';
import nodemailer from 'nodemailer';
import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        return NextResponse.json(await listEmailLogs());
    } catch (error: any) {
        return NextResponse.json({ message: error.message || 'Error consultando historial de envíos' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const userId = await requireActingUserId(req, body);
        const { liquidationId, recipientEmail, attachmentType = 'EXCEL', previewOnly = false } = body;

        const { perms, isSuper } = await getUserPermissionsContext(userId);
        if (!isSuper && perms?.actions?.['commissions.sendEmail'] === false) {
            return NextResponse.json({ message: 'No tiene permiso para enviar correos de comisiones.' }, { status: 403 });
        }

        const loaded = await getLiquidationForEmail(Number(liquidationId));
        if (!loaded) {
            return NextResponse.json({ message: 'Liquidación no encontrada.' }, { status: 404 });
        }
        const { liq, seller } = loaded;
        const targetEmail = String(recipientEmail || seller?.email || '').trim();

        const ticketsCount = liq.details.filter((d: any) => d.serviceCategory === 'TIQUETE').length;
        const servicesCount = liq.details.filter((d: any) => d.serviceCategory !== 'TIQUETE').length;
        const zeroCount = liq.isZeroLiquidation ? liq.details.length : liq.details.filter((d: any) => Number(d.commissionAmount) === 0).length;

        const fileExt = attachmentType === 'PDF' ? 'pdf' : 'xlsx';
        const fileName = `Comisiones_${liq.liquidationNumber}.${fileExt}`;
        let fileBuffer: Buffer;

        if (attachmentType === 'PDF') {
            const doc = new jsPDF({ orientation: 'landscape' });
            doc.setFontSize(14);
            doc.text(`Detalle de Comisiones - ${liq.liquidationNumber}`, 14, 15);
            doc.setFontSize(10);
            doc.text(`Vendedor: ${liq.sellerName} (${liq.sellerCode || ''}) | Período: ${liq.periodLabel}`, 14, 22);
            doc.text(`Tiquetes: ${ticketsCount} | Servicios: ${servicesCount} | En cero: ${zeroCount} | Total Ventas: $${Number(liq.totalFare).toLocaleString()} | Total Comisión: $${Number(liq.totalCommission).toLocaleString()}`, 14, 28);

            autoTable(doc, {
                startY: 34,
                head: [['Factura', 'Tiquete/Servicio', 'Categoría', 'Proveedor', 'Tarifa', '% Com.', 'Valor Comisión', 'Ajuste/Obs.']],
                body: liq.details.map((d: any) => [
                    d.invoiceNumber,
                    d.ticketOrService,
                    d.serviceCategory,
                    d.providerName || '-',
                    `$${Number(d.fareAmount || 0).toLocaleString()}`,
                    `${d.appliedPercent}%`,
                    `$${Number(d.commissionAmount || 0).toLocaleString()}`,
                    d.adjustmentReason || '-'
                ])
            });
            fileBuffer = Buffer.from(doc.output('arraybuffer'));
        } else {
            const wb = new ExcelJS.Workbook();
            const ws = wb.addWorksheet('Comisiones');
            ws.addRow([`Detalle de Comisiones - ${liq.liquidationNumber}`]);
            ws.addRow(['Vendedor:', liq.sellerName, 'Período:', liq.periodLabel]);
            ws.addRow(['Tiquetes:', ticketsCount, 'Servicios:', servicesCount, 'En cero:', zeroCount]);
            ws.addRow(['Total Tarifa:', liq.totalFare, 'Total Comisión:', liq.totalCommission]);
            ws.addRow([]);
            ws.addRow(['Factura', 'Tiquete / Servicio', 'Categoría', 'Proveedor', 'Valor Tarifa', '% Comisión', 'Valor Comisión', 'Ajuste / Observación']);
            for (const d of liq.details) {
                ws.addRow([
                    d.invoiceNumber,
                    d.ticketOrService,
                    d.serviceCategory,
                    d.providerName || '',
                    d.fareAmount,
                    d.appliedPercent,
                    d.commissionAmount,
                    d.adjustmentReason || ''
                ]);
            }
            const arr = await wb.xlsx.writeBuffer();
            fileBuffer = Buffer.from(arr);
        }

        if (previewOnly) {
            return new NextResponse(new Uint8Array(fileBuffer), {
                status: 200,
                headers: {
                    'Content-Type': attachmentType === 'PDF' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'Content-Disposition': `attachment; filename="${fileName}"`
                }
            });
        }

        if (!targetEmail) {
            return NextResponse.json({ message: 'El vendedor no tiene correo electrónico configurado.' }, { status: 400 });
        }

        const htmlBody = `
            <div style="font-family: Arial, sans-serif; color: #1e293b;">
                <h2>Detalle de Comisiones Liquidadas (${liq.liquidationNumber})</h2>
                <p><strong>Vendedor:</strong> ${liq.sellerName} (${liq.sellerCode || 'N/A'})</p>
                <p><strong>Período:</strong> ${liq.periodLabel}</p>
                <ul>
                    <li><strong>Cantidad de tiquetes:</strong> ${ticketsCount}</li>
                    <li><strong>Cantidad de servicios:</strong> ${servicesCount}</li>
                    <li><strong>Total ventas consideradas (Tarifa):</strong> $${Number(liq.totalFare).toLocaleString()}</li>
                    <li><strong>Total comisiones:</strong> $${Number(liq.totalCommission).toLocaleString()}</li>
                    <li><strong>Liquidaciones en cero:</strong> ${zeroCount}</li>
                </ul>
                ${liq.observations || liq.zeroReason ? `<p><strong>Observaciones / Ajustes:</strong> ${liq.observations || liq.zeroReason}</p>` : ''}
                <p>Se adjunta el detalle completo de facturas y servicios en formato ${attachmentType}.</p>
            </div>
        `;

        const smtpHost = process.env.SMTP_HOST;
        const smtpPort = Number(process.env.SMTP_PORT || 587);
        const smtpUser = process.env.SMTP_USER;
        const smtpPass = process.env.SMTP_PASS;
        const smtpFrom = process.env.SMTP_FROM || smtpUser || 'no-reply@korex.local';

        let sendStatus = 'ENVIADO';
        let errorMessage: string | null = null;

        if (!smtpHost) {
            sendStatus = 'PENDIENTE_SMTP';
            errorMessage = 'Servidor SMTP no configurado en variables de entorno (SMTP_HOST). Registro guardado en bitácora.';
        } else {
            try {
                const transporter = nodemailer.createTransport({
                    host: smtpHost,
                    port: smtpPort,
                    secure: smtpPort === 465,
                    auth: smtpUser ? { user: smtpUser, pass: smtpPass } : undefined
                });
                await transporter.sendMail({
                    from: smtpFrom,
                    to: targetEmail,
                    subject: `Korex - Detalle de Comisiones ${liq.liquidationNumber} (${liq.periodLabel})`,
                    html: htmlBody,
                    attachments: [{ filename: fileName, content: fileBuffer }]
                });
            } catch (mailErr: any) {
                sendStatus = 'ERROR';
                errorMessage = mailErr?.message || 'Error enviando correo SMTP';
            }
        }

        const log = await createEmailLog({
            liquidationId: liq.id,
            sellerId: liq.sellerId,
            sellerCode: liq.sellerCode,
            recipientEmail: targetEmail,
            periodLabel: liq.periodLabel,
            attachmentType,
            attachmentName: fileName,
            status: sendStatus,
            errorMessage,
            sentBy: userId
        });

        await insertCommissionAuditLog({
            userId,
            operation: 'ENVIO_CORREO_COMISIONES',
            entityType: 'CommissionEmailLog',
            entityId: String(log.id),
            newValues: { recipientEmail: targetEmail, status: sendStatus, fileName }
        });

        return NextResponse.json({ log, message: sendStatus === 'ENVIADO' ? 'Correo enviado exitosamente.' : errorMessage });
    } catch (error: any) {
        if (error instanceof MissingActingUserError) return NextResponse.json({ message: error.message }, { status: 401 });
        return NextResponse.json({ message: error.message || 'Error procesando envío de correo' }, { status: 500 });
    }
}

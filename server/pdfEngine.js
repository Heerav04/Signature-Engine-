const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const crypto = require('crypto');

function computeHash(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function processPDF(pdfBuffer, fields) {
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    const pages = pdfDoc.getPages();
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    for (const field of fields) {
        // Default to page 0 if not specified
        const pageIndex = field.pageIndex || 0;
        if (pageIndex >= pages.length) continue;

        const page = pages[pageIndex];
        const { width, height } = page.getSize();

        // 1. Calculate the User's Box on PDF (in Points)
        // field.x, field.y, field.w, field.h are Relative (0-1)
        const boxX = field.x * width;

        // Browser Y is from Top. PDF Y is from Bottom.
        // The User's Box Top Y in PDF coords:
        const boxTopY = height - (field.y * height);

        const boxW = field.w * width;
        const boxH = field.h * height;
        const boxBottomY = boxTopY - boxH;

        if (field.type === 'signature' || field.type === 'image') {
            if (!field.value) continue; // Skip if no image data

            // Retrieve Buffer from Base64
            // Expecting base64 string like "data:image/png;base64,..."
            const base64Data = field.value.replace(/^data:image\/\w+;base64,/, '');
            const imgBuffer = Buffer.from(base64Data, 'base64');

            let embeddedImage;
            try {
                embeddedImage = await pdfDoc.embedPng(imgBuffer);
            } catch (e) {
                try {
                    embeddedImage = await pdfDoc.embedJpg(imgBuffer);
                } catch (e2) {
                    console.error("Could not embed image", e2);
                    continue;
                }
            }

            // Aspect Ratio Logic
            const { width: imgW, height: imgH } = embeddedImage;

            // Scale to FIT (Contain) within boxW/boxH
            const scaleX = boxW / imgW;
            const scaleY = boxH / imgH;
            const scale = Math.min(scaleX, scaleY);

            const targetWidth = imgW * scale;
            const targetHeight = imgH * scale;

            // Center the image in the box
            const offsetX = (boxW - targetWidth) / 2;
            const offsetY = (boxH - targetHeight) / 2;

            page.drawImage(embeddedImage, {
                x: boxX + offsetX,
                y: boxBottomY + offsetY, // pdf-lib drawImage y is bottom-left
                width: targetWidth,
                height: targetHeight,
            });
        }
        else if (field.type === 'text' || field.type === 'date') {
            // Dynamic font size: 60% of box height
            const fontSize = Math.max(8, boxH * 0.6);

            // Use value or label
            const textToDraw = field.value || field.label || "";

            const textWidth = helveticaFont.widthOfTextAtSize(textToDraw, fontSize);

            // Center text in box
            const offsetX = (boxW - textWidth) / 2;
            const offsetY = (boxH - fontSize) / 2;

            page.drawText(textToDraw, {
                x: boxX + offsetX,
                y: boxBottomY + offsetY + (fontSize / 5), // approximate baseline fix
                size: fontSize,
                font: helveticaFont,
                color: rgb(0, 0, 0),
            });
        }
        else if (field.type === 'radio') {
            // Draw a circle or checkmark
            // Center it
            const cx = boxX + (boxW / 2);
            const cy = boxBottomY + (boxH / 2);
            const radius = Math.min(boxW, boxH) / 3;

            page.drawCircle({
                x: cx,
                y: cy,
                size: radius,
                borderColor: rgb(0, 0, 0),
                borderWidth: 1,
            });

            // If checked (value is truthy), fill it or draw inner circle
            if (field.value === 'checked' || field.checked) {
                page.drawCircle({
                    x: cx,
                    y: cy,
                    size: radius / 1.5,
                    color: rgb(0, 0, 0),
                });
            }
        }
    }

    const signedPdfBuffer = await pdfDoc.save();

    // Audit Log
    const originalHash = computeHash(pdfBuffer);
    const signedHash = computeHash(Buffer.from(signedPdfBuffer));

    return {
        signedPdfBuffer: Buffer.from(signedPdfBuffer),
        log: { originalHash, signedHash }
    };
}

module.exports = { processPDF };

// Numeric SD / Sales Order references ignore leading zeros without numeric conversion.
const sdReferenceKey=value=>{const text=String(value??'').trim().toUpperCase();return /^\d+$/.test(text)?text.replace(/^0+(?=\d)/,''):text;};
module.exports={sdReferenceKey};

# Upload SR extraction audit

The office upload previously waited for one vision request before saving the report. The model received the untouched file and returned a flat set of strings. The user could edit those strings, but there were no confidence flags, independent checks, matching suggestions, or comparison with the original inside the editor.

The office flow now saves the original and a pending report first. A separate request reads the report and saves the result only if the report is still awaiting extraction. A manual save or a review decision takes precedence over a late response. The report stays available if processing fails or the tab closes. Field technician uploads and the existing review API use their original paths.

- The first pass reads all report fields and returns sections, tables, and explicitly marked checkboxes separately. It uses the server's existing OpenAI API key and the optional `MAINTENANCE_VISION_MODEL` setting. The default is GPT-5.4 mini.
- Working copies of photographs and single-page scans get EXIF orientation, shadow normalization and contrast enhancement. Detected page corners and rotation can be used to rectify the second-pass view. Multi-page PDFs are read as documents so no pages are dropped.
- One additional request can verify uncertain fields using up to eight crops. Blank fields are skipped. Conflicting readings need manual review. Suggested database matches are displayed separately. A confidently read technician name can be normalized to a unique close roster match in the report, while the original reading remains in extraction metadata.
- Staff can compare the saved original with extraction results. Saved corrections are audited per report. Only relevant equipment spellings from corrections recorded before approval can appear as examples in a later verification prompt.

## Accuracy measurement

Regression tests use synthetic photos and a scanned PDF with controlled AI responses. They cover the routing, image handling, validation, uncertain fields, failure fallback and manual-edit protection. These tests do not measure model recognition accuracy.

For a live comparison, prepare a JSON array with entries such as `{"file":"samples/scan-01.jpg","mimeType":"image/jpeg","expected":{"refrigerant":"R-410A","serialNumber":""}}`. Record ground truth after checking the original, include unreadable or blank fields as empty strings, and cover clear, shadowed, rotated, blurry, and multi-page samples. Use only authorized files for the remote inference calls.

Run `node scripts/benchmark-maintenance-extraction.cjs path/to/manifest.json` in an environment with `OPENAI_API_KEY` configured. It runs the prior single-pass prompt and the new pipeline on the same files and reports field correctness, false fills, verification rate per sample and request time. The local workspace did not have an API key, so live baseline and improved accuracy numbers are pending.

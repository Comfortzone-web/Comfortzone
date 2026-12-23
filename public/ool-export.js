/* OOL workbook export reuses the application's XLSX cell and ZIP writers. */
window.OOLExcel = (() => {
  const headers = ['S.No.', 'SOR No.', 'SD Document', 'PO Date', 'PO No.', 'Project', 'Model', 'Order Qty', 'OC Qty', 'Requested Qty', 'Delivery Confirmed Qty', 'Delivered Qty', 'Available Qty', 'Unit Price (AED)', 'Amount (AED)', 'Status'];
  const widths = [8, 17, 19, 14, 27, 42, 36, 12, 12, 14, 18, 14, 14, 18, 20, 24];
  function excelDate(value) {
    const text=String(value||''),iso=text.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/),local=text.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
    if(!iso&&!local)return text;
    const [year,month,day]=iso?iso.slice(1).map(Number):[Number(local[3]),Number(local[2]),Number(local[1])];
    const stamp=Date.UTC(year,month-1,day),date=new Date(stamp);
    return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day?(stamp-Date.UTC(1899,11,30))/86400000:text;
  }
  function build(lines) {
    const rows=[workbookRowXml(1,headers.map((value,index)=>({column:index+1,value,style:1}))).replace('<row r="1">','<row r="1" ht="34" customHeight="1">')];
    lines.forEach((line,index)=>{
      const values=[index+1,String(line.sor??''),String(line.sd??''),excelDate(line.documentDate||line.poDate),String(line.poNo??''),line.project||'',line.model||'',line.orderQty,line.confirmedQty,line.requested,line.deliveryConfirmed,line.received,line.available,Number.isFinite(line.priceCents)?line.priceCents/100:'',Number.isFinite(line.amountCents)?line.amountCents/100:'',line.status||''];
      const base=index%2?6:2;
      const cells=values.map((value,i)=>({column:i+1,value:value??'',style:base+(i===3?3:i===13||i===14?2:i===0||i>=7&&i<=12?1:0)}));
      const height=Math.min(90,Math.max(30,Math.ceil(String(line.project||'').length/38)*15,Math.ceil(String(line.model||'').length/32)*15));
      rows.push(workbookRowXml(index+2,cells).replace(`<row r="${index+2}">`,`<row r="${index+2}" ht="${height}" customHeight="1">`));
    });
    const end=lines.length+1,total=end+1;
    const totalKeys={7:'orderQty',8:'confirmedQty',9:'requested',10:'deliveryConfirmed',11:'received',12:'available',14:'amountCents'};
    const totals=headers.map((_,i)=>{
      const cell={column:i+1,value:i===6?'Total':'',style:i===14?11:10};
      if(totalKeys[i]){
        cell.formula=lines.length?`SUM(${workbookColumnName(i+1)}2:${workbookColumnName(i+1)}${end})`:'0';
        cell.value=lines.reduce((sum,line)=>sum+(Number(line[totalKeys[i]])||0),0)/(i===14?100:1);
      }
      return cell;
    });
    rows.push(workbookRowXml(total,totals));
    const cols=widths.map((width,i)=>`<col min="${i+1}" max="${i+1}" width="${width}" customWidth="1"/>`).join('');
    const xml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:P${total}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="30"/><cols>${cols}</cols><sheetData>${rows.join('')}</sheetData><autoFilter ref="A1:P${end}"/><printOptions horizontalCentered="1"/><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
    const xfs=[`<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`,`<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`];
    for(const fill of [0,3])for(const [numFmt,align] of [[0,'left'],[0,'center'],[4,'right'],[164,'center']])xfs.push(`<xf numFmtId="${numFmt}" fontId="0" fillId="${fill}" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center" wrapText="1"/></xf>`);
    for(const numFmt of [0,4])xfs.push(`<xf numFmtId="${numFmt}" fontId="2" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>`);
    const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="3"><font><sz val="10"/><color rgb="FF17345A"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FF17345A"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173B68"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF5F8FC"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F0FC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD9E3EF"/></left><right style="thin"><color rgb="FFD9E3EF"/></right><top style="thin"><color rgb="FFD9E3EF"/></top><bottom style="thin"><color rgb="FFD9E3EF"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="12">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    const files={
      '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
      '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml':`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="OOL List" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'OOL List'!$1:$1</definedName></definedNames><calcPr calcMode="auto"/></workbook>`,
      'xl/_rels/workbook.xml.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml':xml,'xl/styles.xml':styles
    };
    return new Blob([workbookZip(files)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  return {build};
})();

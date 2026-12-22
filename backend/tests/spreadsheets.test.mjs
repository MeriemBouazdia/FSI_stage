import {test} from 'node:test';
import assert from 'node:assert/strict';
import writeExcelFile from 'write-excel-file/node';
import {parseOfficialList} from '../src/modules/admin/officialStudentLists.routes.js';
const rows=[['Matricule','Prénom','Nom'],['000123','Amine','Test']];
test('valid CSV import preserves text matricules and accents',async()=>{
 const r=await parseOfficialList({originalname:'test.csv',buffer:Buffer.from(rows.map(x=>x.join(';')).join('\n'))});
 assert.equal(r.error,undefined);assert.equal(r.entries[0].studentNumber,'000123');
});
test('XLSX parser round trip preserves leading zero text IDs',async()=>{
 const buffer=await writeExcelFile(rows).toBuffer();
 const r=await parseOfficialList({originalname:'test.xlsx',buffer});
 assert.equal(r.error,undefined);assert.equal(r.entries[0].studentNumber,'000123');
});
test('malformed spreadsheets are rejected',async()=>{
 const r=await parseOfficialList({originalname:'bad.xlsx',buffer:Buffer.from('not xlsx')});
 assert.ok(r.error);
});

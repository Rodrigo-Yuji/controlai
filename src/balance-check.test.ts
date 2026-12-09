import test from 'node:test';
import assert from 'node:assert/strict';
import {balanceComparison,dailyBankBalances,isBoxMove,parseStatement,statementBalance} from './reconciliation.ts';
const ofx=`<OFX><BANKID>0260</BANKID><ACCTID>123</ACCTID><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261201000000[-3:BRT]</DTPOSTED><TRNAMT>-32.86</TRNAMT><FITID>a</FITID><MEMO>Compra no débito</MEMO></STMTTRN>
<STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261202000000[-3:BRT]</DTPOSTED><TRNAMT>-24.90</TRNAMT><FITID>b</FITID><MEMO>Aplicação RDB</MEMO></STMTTRN>
<STMTTRN><TRNTYPE>CREDIT</TRNTYPE><DTPOSTED>20261204000000[-3:BRT]</DTPOSTED><TRNAMT>100.00</TRNAMT><FITID>c</FITID><MEMO>Pix recebido</MEMO></STMTTRN>
</BANKTRANLIST><LEDGERBAL><BALAMT>500.00</BALAMT><DTASOF>20261205000000[-3:BRT]</DTASOF></LEDGERBAL></OFX>`;
test('daily bank balance check finds the day the difference appears',()=>{
 const rows=parseStatement(ofx,'ofx'),end=statementBalance(ofx)!;
 assert.deepEqual(end,{date:'2026-12-05',balance:50000});
 const days=dailyBankBalances(rows,end);
 assert.deepEqual(days.map(d=>[d.date,d.bank]),[['2026-12-01',42490],['2026-12-02',40000],['2026-12-03',40000],['2026-12-04',50000],['2026-12-05',50000]]);
 const app=(date:string)=>({'2026-12-01':42490,'2026-12-02':42490,'2026-12-03':42490,'2026-12-04':52490,'2026-12-05':52490} as Record<string,number>)[date];
 const check=balanceComparison(days,app);
 assert.deepEqual(check.filter(d=>d.changed).map(d=>d.date),['2026-12-02']);
 assert.equal(check.at(-1)!.diff,2490);
 assert.ok(isBoxMove('Aplicação RDB'));assert.ok(isBoxMove('Resgate RDB'));assert.ok(!isBoxMove('Pix recebido'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {brevoSandbox,paypalSandboxOrder,verifySandboxCapture} from '../lib/provider-sandbox.mjs';
const quote={id:'12345678-1234-1234-1234-123456789abc',status:'accepted',currency:'USD',amount_cents:2599};
const capture={id:'ORDER-TEST',status:'COMPLETED',purchase_units:[{reference_id:quote.id,custom_id:quote.id,payee:{merchant_id:'MERCHANT-TEST'},payments:{captures:[{id:'CAPTURE-TEST',status:'COMPLETED',amount:{currency_code:'USD',value:'25.99'}}]}}]};
test('Brevo uses sandbox and never reports actual delivery',async()=>{
 const result=await brevoSandbox({apiKey:'mock-key',senderEmail:'sender@example.invalid',recipientEmail:'recipient@example.invalid',subject:'Quote ready',textContent:'Sign in'},async(url,opts)=>{
  assert.equal(url,'https://api.brevo.com/v3/smtp/email');assert.equal(JSON.parse(opts.body).headers['X-Sib-Sandbox'],'drop');return {ok:true,json:async()=>({messageId:'mock'})};});
 assert.equal(result.delivered,false);assert.equal(result.providerAccepted,true);
});
test('PayPal uses sandbox and exact accepted quote price',async()=>{
 const result=await paypalSandboxOrder({accessToken:'mock-token',quote,requestId:'test-order-1'},async(url,opts)=>{
  assert.equal(url,'https://api-m.sandbox.paypal.com/v2/checkout/orders');assert.equal(JSON.parse(opts.body).purchase_units[0].amount.value,'25.99');return {ok:true,json:async()=>({id:'ORDER-TEST',status:'CREATED'})};});
 assert.equal(result.mode,'sandbox');assert.equal(result.orderId,'ORDER-TEST');
});
test('Capture verification fails closed and never authorizes real receipts',()=>{
 const verify=order=>verifySandboxCapture({order,quote,expectedOrderId:'ORDER-TEST',expectedMerchantId:'MERCHANT-TEST'});
 assert.equal(verify(capture).receiptEligible,false);
 assert.throws(()=>verify({...capture,status:'APPROVED'}));
 assert.throws(()=>verify({...capture,purchase_units:[{...capture.purchase_units[0],payee:{merchant_id:'OTHER'}}]}));
 assert.throws(()=>verify({...capture,purchase_units:[{...capture.purchase_units[0],payments:{captures:[{id:'CAP',status:'COMPLETED',amount:{currency_code:'USD',value:'1.00'}}]}}]}));
});

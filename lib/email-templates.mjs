// Templates only; no delivery worker or sender configured.
const copy=Object.freeze({new_request:['New support request','A new support request is available in your Nickwrite workspace.'],quote_offered:['Your Nickwrite quotation is ready','Sign in to review the quotation price and scope.'],quote_accepted:['Quotation accepted','A customer accepted a quotation. This does not indicate payment.'],quote_declined:['Quotation declined','A customer declined a quotation.'],new_message:['New Nickwrite message','A new message is available in your secure conversation.']});
export function notificationTemplate(kind,recipientRole){
 if(!Object.hasOwn(copy,kind)||!['admin','customer'].includes(recipientRole))throw new Error('Invalid notification');
 const [subject,body]=copy[kind],link=recipientRole==='admin'?'https://nickwrite.vercel.app/admin':'https://nickwrite.vercel.app/account';
 return {subject,textContent:body+'\n\nOpen your workspace: '+link+'\n\nNickwrite · Write smarter. Achieve more.'};
}

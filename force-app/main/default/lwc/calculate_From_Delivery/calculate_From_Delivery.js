import { LightningElement,api } from 'lwc';
import calculateDelivery from '@salesforce/apex/TMS_DeliveryListView.calculateDelivery';
export default class Calculate_From_Delivery extends LightningElement {
@api recordId;
connectedCallback() {
    console.log('00000000');
   calculateDelivery({recId : this.recordId}).then(res=>{
    console.log('Res :'+res);
        if(res==true)
        {
            window.location.reload(); 
        }
   }).catch(err=>{

   });
}
}
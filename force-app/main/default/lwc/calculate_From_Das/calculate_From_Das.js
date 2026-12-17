import { LightningElement,api } from 'lwc';
import calculateDas from '@salesforce/apex/TMS_DeliveryListView.calculateDas';
export default class Calculate_From_Das extends LightningElement {
@api recordId;
connectedCallback() {
   calculateDas({recordId : this.recordId}).then(res=>{
    console.log('Res :'+res);
        if(res==true)
        {
            window.location.reload(); 
        }
   }).catch(err=>{

   });
}
}
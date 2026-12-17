import { LightningElement, api } from 'lwc';
import makeCallout from '@salesforce/apex/FleetXjobCancelCallout.makeCallout';
export default class JobCancel extends LightningElement 
{
@api recordId;
@api p1;
show=true;
messagetoDisplay;

connectedCallback() {
// console.log('7666 recordId :'+this.recordId);
   // 
    //code
}    
handleClick() {
console.log('handleClick recordId :'+this.recordId);
this.cancelOrder();
}
cancelOrder()
{
    console.log('20 inside cancelOrder');
    console.log('21 inside recordId :'+this.recordId);
    if(this.recordId!=null)
    {  console.log('24 inside cancelOrder');
        makeCallout({
            recId:this.recordId
        }).then(res=>{
            console.log('27 inside cancelOrder  res:'+res);
            if(res!=null)
            {  console.log('29 inside cancelOrder  res:'+res);
                if(res=='Cancelled')
                {
                    this.show=false;
                    this.messagetoDisplay='Job Cancelled Successfully';
                }
                else
                {
                    console.log('37 :');
                }           
            }
            else
            {
                console.log('42 :');
            }
        }).catch(err=>{
            console.log('err :'+err);
        });
    }

}
}
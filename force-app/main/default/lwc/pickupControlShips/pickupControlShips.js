import { LightningElement,track,api } from 'lwc';
import getShipementList from '@salesforce/apex/PickupControlShips.getShipementList';
import updateShipementList from '@salesforce/apex/PickupControlShips.updateShipementList';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class PickupControlShips extends LightningElement 
{
    @api recordId;
    @track shipList;
    @track showMessage=false;
 connectedCallback() 
 {
     console.log('RecordId :'+this.recordId);
     this.getShipmentsList();
 }
handleDelete(event)
{
    console.log('handle');
    const recId = event.currentTarget.dataset.recordId;
    console.log('recId :'+recId);
    updateShipementList({
        recordId:recId
    }).then(res=>{
        if(res!=null)
        {
            this.getShipmentsList();
            const evt = new ShowToastEvent({
            title: 'Success',
            message: 'Shipment '+res+' Deleted Successfully',
            variant: 'success',
            });
            this.dispatchEvent(evt);
        }
        else
        {
            
        }
    }).catch(err=>{
            const evt = new ShowToastEvent({
            title: 'Error',
            message: 'Error While Deleting a Shipment',
            variant: 'error',
            });
            this.dispatchEvent(evt);
    });
}
 getShipmentsList(event)
 {
     getShipementList({
         recordId:this.recordId
     }).then(res=>{
         console.log('Res:'+res[0].Name);
         if(res!=null)
         {
             this.showMessage=false;
             this.shipList=res;
         }
         else
         {
            console.log('No Shipments 123');
            this.shipList=null;
            this.showMessage=true;             
         }
     }).catch(err=>{
        console.log('No Shipments');
        this.shipList=null;
        this.showMessage=true;
     });
 }
}
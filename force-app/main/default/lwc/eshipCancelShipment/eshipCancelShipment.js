import { LightningElement,api,track,wire } from 'lwc';
import { CloseActionScreenEvent } from 'lightning/actions';
import { getRecord } from 'lightning/uiRecordApi';

// Import fields
import Shipper_Account from '@salesforce/schema/Shipment__c.Shipper_Name_TMS__c';
import Consignee_Account from '@salesforce/schema/Shipment__c.Consignee_Address_Book__c';
import Origin_Address from '@salesforce/schema/Shipment__c.Origin_Address_Name__c';
import Destination_Address from '@salesforce/schema/Shipment__c.Destination_Address_Name__c';

const FIELDS = [Shipper_Account, Consignee_Account,Destination_Address,Origin_Address];

export default class EshipCancelShipment extends LightningElement 
{
    @api recordId;
    shipAcc;
    consignAcc;
    orgAdd;
    destAdd;

    @wire(getRecord, { recordId: '$recordId', fields: FIELDS })
    wiredRecord({ error, data }) {
        if (data) {
            this.shipAcc = data.fields.Shipper_Name_TMS__c.value;
            this.consignAcc = data.fields.Consignee_Address_Book__c.value;
            this.orgAdd = data.fields.Origin_Address_Name__c.value;
            this.destAdd = data.fields.Destination_Address_Name__c.value;
            console.log('28 data :'+JSON.stringify(data));
            console.log('28 consignAcc :'+this.consignAcc);
            console.log('28 shipAcc :'+this.shipAcc);
            console.log('28 orgAdd :'+this.orgAdd);
            console.log('28 destAdd :'+this.destAdd);
        } else if (error) {
            console.error(error);
        }
    }

    connectedCallback() {
        console.log('recordId :'+this.recordId);
    }
    renderedCallback(){
        console.log('10 recordId :'+this.recordId);
    }
    handleSuccess(event) {
        console.log('Record Updated: ', event.detail.id);

        // Close Quick Action popup
        this.dispatchEvent(new CloseActionScreenEvent());
    }

    handleCancel() {
        this.dispatchEvent(new CloseActionScreenEvent());
    }
}
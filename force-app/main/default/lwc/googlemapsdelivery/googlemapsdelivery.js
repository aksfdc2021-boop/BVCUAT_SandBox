import { LightningElement,api,wire  } from 'lwc';
import { getRecord } from 'lightning/uiRecordApi';
import URL_LiNK from '@salesforce/schema/Delivery__c.Consignee_Maps_Link__c';

const FIELDS = [URL_LiNK];
export default class GoogleMapsPickup extends LightningElement {
    @api recordId;
    url;
    @wire(getRecord, { recordId: '$recordId', fields: FIELDS })
    wiredRecord({ data, error }) {
        if (data) {
           console.log('11 Data :'+JSON.stringify(data));
           if(data)
           {
                this.url = data.fields.Consignee_Maps_Link__c.value;
                console.log('this.url :'+this.url);
                window.open(this.url, '_blank', 'noopener,noreferrer');
           }
           else
           {
            console.log('ERROR');
           }
            
        } else if (error) {
            console.error(error);
        }
    }
}
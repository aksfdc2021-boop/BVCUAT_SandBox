import { LightningElement, api,wire } from 'lwc';
import { getRecord, getFieldValue } from 'lightning/uiRecordApi'
import TYPE_FIELD from '@salesforce/schema/Shipment__c.Customer_Product_Category__c';

export default class ShipmentTypeBadge extends LightningElement {
    @api shipType; // value passed from parent
    @api recordId;

    shipType;

    @wire(getRecord, {
        recordId: '$recordId',
        fields: [TYPE_FIELD]
    })
    getShipment({ data, error }) {
        if (data) {
            this.shipType = getFieldValue(data, TYPE_FIELD);
            console.log('18 this.shipType :'+this.shipType);
            this.shipType = 'eCOM';
        } else if (error) {
            console.error('Error fetching record:', error);
        }
    }
    get label() {
        if (!this.shipType) return '';

        if (this.shipType === 'eCOM' || this.shipType === 'eSHIP') {
            return '🔵 eSHIP';
        }
        if (this.shipType === 'valSHIP') {
            return 'valSHIP';
        }
        return this.shipType;
    }

    get badgeClass() {
        if (!this.shipType) return '';

        if (this.shipType === 'eCOM' || this.shipType === 'eSHIP') {
            return 'badge blue';
        }
        if (this.shipType === 'valSHIP') {
            return 'badge green';
        }
        return 'badge';
    }
}
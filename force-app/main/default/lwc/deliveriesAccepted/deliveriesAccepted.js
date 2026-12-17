import { LightningElement, track, wire,api } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

import { getBarcodeScanner } from 'lightning/mobileCapabilities';
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c';
import { refreshApex } from '@salesforce/apex'
import FORM_FACTOR from '@salesforce/client/formFactor';
import bagBySecureBagId from "@salesforce/apex/TMS_DeliveryListView.bagBySecureBagId";
import getAcceptedDeliveries from "@salesforce/apex/TMS_DeliveryListView.getAcceptedDeliveries";
import getSB_ByDelivery from "@salesforce/apex/TMS_DeliveryListView.getSB_ByDelivery";
import getShipments from '@salesforce/apex/TMS_DeliveryListView.getShipments';
import saveReceiverIdPhoto from '@salesforce/apex/TMS_DeliveryListView.saveReceiverIdPhoto';
import saveDeliveryLinesPhoto from '@salesforce/apex/TMS_DeliveryListView.saveDeliveryLinesPhoto';

import completeDeliveries from '@salesforce/apex/TMS_DeliveryListView.completeDeliveries';
import resendOtp from '@salesforce/apex/TMS_DeliveryListView.resendOtp';

import updateContactDetails from '@salesforce/apex/TMS_DeliveryListView.updateContactDetails';
import saveSBImage from '@salesforce/apex/TMS_DeliveryListView.saveSBImage';

const STORAGE_KEY = 'delivery_ui_state';

export default class DeliveriesAccepted extends LightningElement {
@api selectedDeliveries;
@api allselectedDeliveries;

persistChildState() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
            screen: 'SUB1',
            selectedAddress: this.selectedAddress,
            selectedDeliveries: this.selectedDeliveries
        })
    );
}

connectedCallback() {
    this.persistChildState(); // 🔥 ensures refresh keeps this screen
}

selectedD(event)
{

}

goBack()
{
   this.dispatchEvent(
            new CustomEvent('childone', {
                detail: false
            })
        );
}
}
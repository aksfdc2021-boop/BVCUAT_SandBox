/* LWC      : awbRequestForm
 * Author   : Sanket.pisal@bvclogistics.com
 * Date     : June 2024
 */

import { LightningElement, track } from 'lwc';
import getShipmentByNoteNumber from '@salesforce/apex/ShipmentController.getShipmentByNoteNumber';
import updateAndSubmitForApproval from '@salesforce/apex/ShipmentController.updateShipmentWithoutApproval';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';

export default class ShipmentForm extends NavigationMixin(LightningElement) {
    @track shipmentId;
    @track transportType = '';
    @track shippingNoteNumber = '';
    @track originCity = '';
    @track destinationCity = '';
    @track productDescription = '';
    @track shipmentValue = '';
    @track grossweight = '';
    @track billingAccount = '';
    @track extraChargesAmount = ''; 
    @track isLoading = false;

    transportTypeOptions = [
        { label: 'Air', value: 'Air' },
        { label: 'Road', value: 'Road' }
    ];

    handleTransportTypeChange(event) {
        this.transportType = event.target.value;

        // Default extra charges amount when Air or Road is selected
        if (this.transportType === 'Air' || this.transportType === 'Road') {
            this.extraChargesAmount = 10000;
        } else {
            this.extraChargesAmount = null; // Clear for other transport types
        }
    }

    handleExtraChargesChange(event) {
        this.extraChargesAmount = event.target.value;
    }

    handleShippingNoteChange(event) {
        this.shippingNoteNumber = event.target.value;
        if (this.shippingNoteNumber.length < 8) {
            this.clearShipmentDetails();
        } else {
            this.fetchShipmentDetails();
        }
    }

    fetchShipmentDetails() {
        this.isLoading = true;
        getShipmentByNoteNumber({ shippingNoteNumber: this.shippingNoteNumber })
            .then(result => {
                if (result) {
                    this.shipmentId = result.Id;
                    this.originCity = result.Origin_Address_City__c;
                    this.destinationCity = result.Destination_Address_City__c;
                    this.productDescription = result.Product_Description__c;
                    this.shipmentValue = result.Shipment_Value__c;
                    this.grossweight = result.Gross_Weight__c;
                    this.billingAccount = result.Billing_Account__r.Name;
                } else {
                    this.showToast('Error', 'No shipment found with the given Shipping Note Number', 'error');
                    this.clearShipmentDetails();
                }
            })
            .catch(error => {
                this.showToast('Error', 'Error fetching shipment details.', 'error');
                this.clearShipmentDetails();
            })
            .finally(() => {
                this.isLoading = false;
            });
    }

    clearShipmentDetails() {
        this.shipmentId = '';
        this.originCity = '';
        this.destinationCity = '';
        this.productDescription = '';
        this.shipmentValue = '';
        this.grossweight = '';
        this.billingAccount = '';
        this.extraChargesAmount = ''; 
    }

    handleSave() {
        if (!this.productDescription || !this.shipmentValue || !this.grossweight || !this.billingAccount) {
            this.showToast('Error', 'All mandatory fields (Product Description, Shipment Value, Gross Weight, Billing Account) must be filled', 'error');
            return;
        }

        const extraCharges = Number(this.extraChargesAmount);

        if (this.transportType === 'Air' || this.transportType === 'Road') {
            if (isNaN(extraCharges) || extraCharges < 10000) {
                this.showToast('Error', 'Extra Charges Amount must be at least 10000 for Air and Road transport types.', 'error');
                return;
            }
        }

        this.isLoading = true;
        const fields = {
            Id: this.shipmentId,
            Transport_Type__c: this.transportType,
            Extra_Charges_Amount__c: extraCharges
        };

        updateAndSubmitForApproval({ shipment: fields })
            .then(() => {
                this.showToast('Success', 'Shipment updated successfully', 'success');
                this.navigateToRecordPage();
            })
            .catch(error => {
                this.showToast('Error', error.body.message, 'error');
            })
            .finally(() => {
                this.isLoading = false;
            });
    }

    navigateToRecordPage() {
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.shipmentId,
                objectApiName: 'Shipment__c',
                actionName: 'view'
            }
        });
    }

    showToast(title, message, variant) {
        const event = new ShowToastEvent({
            title,
            message,
            variant
        });
        this.dispatchEvent(event);
    }
}
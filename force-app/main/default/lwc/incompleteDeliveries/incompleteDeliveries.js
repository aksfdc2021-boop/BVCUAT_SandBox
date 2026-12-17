import { LightningElement, wire, track } from 'lwc';
import getIncopletedShipments from '@salesforce/apex/TMS_DeliveryListView.getIncopletedShipments';
import { refreshApex } from '@salesforce/apex';
import { NavigationMixin } from 'lightning/navigation';

export default class IncompleteDeliveries extends NavigationMixin(LightningElement) {
    @track shipments;
    isLoading = true;
    wiredResult;

    @wire(getIncopletedShipments)
    wiredShipments(result) {
        this.wiredResult = result;
        const { data, error } = result;

        this.isLoading = false;

        if (data) {
            this.shipments = data;
        } else if (error) {
            console.error(error);
        }
    }

    // 🔄 Call this whenever backend data changes
    refreshData() {
        refreshApex(this.wiredResult);
    }
navigateToRecord(event) {
        const recordId = event.currentTarget.dataset.id;
        console.log('31 recordId :'+recordId);
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: recordId,
                actionName: 'view'
            }
        });
    }    
}
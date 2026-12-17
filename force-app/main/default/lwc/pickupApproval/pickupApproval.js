import { LightningElement, wire, track } from 'lwc';
import getPendingApprovals from '@salesforce/apex/PickupApprovalController.getPendingApprovals';
import processApprovals from '@salesforce/apex/PickupApprovalController.processApprovals';
import updatePickupDate from '@salesforce/apex/PickupApprovalController.updatePickupDate';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

export default class PickupApprovalList extends LightningElement {

    @track data = [];
    selectedRows = [];
    wiredResult;

    isModalOpen = false;
    selectedPickupId;
    pickupDateTime;

    columns = [
        { label: 'Pickup Name', fieldName: 'pickupName' },
        { label: 'Customer', fieldName: 'customerName' },
        { label: 'Address', fieldName: 'shipperAddress' },
        {
            label: 'Pickup Date',
            fieldName: 'pickupDateTime',
            type: 'date',
            typeAttributes: {
                year: 'numeric',
                month: 'short',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            }
        },
        { label: 'Created Date', fieldName: 'createdDate', type: 'date' },
        {
            type: 'button',
            typeAttributes: {
                label: 'Modify',
                name: 'modify',
                variant: 'brand'
            }
        }
    ];

    @wire(getPendingApprovals)
    wiredApprovals(result){
        this.wiredResult = result;
        if(result.data){
            this.data = result.data;
        }
    }

    handleRowSelection(event){
        this.selectedRows = event.detail.selectedRows.map(row => row.workItemId);
    }

    handleRowAction(event){
        const row = event.detail.row;
        this.selectedPickupId = row.pickupId;
        this.pickupDateTime = row.pickupDateTime;
        this.isModalOpen = true;
    }

    handleDateChange(event){
        this.pickupDateTime = event.target.value;
    }

    closeModal(){
        this.isModalOpen = false;
    }

    savePickup(){

        if(!this.pickupDateTime){
            this.showToast('Error','Please select date & time','error');
            return;
        }

        updatePickupDate({
            pickupId: this.selectedPickupId,
            pickupDateTime: this.pickupDateTime
        })
        .then(()=>{
            this.showToast('Success','Pickup updated','success');
            this.isModalOpen = false;
            return refreshApex(this.wiredResult);
        })
        .catch(error=>{
            this.showToast('Error', error.body.message,'error');
        });
    }

    handleApprove(){
        this.process('Approve');
    }

    handleReject(){
        this.process('Reject');
    }

    process(action){

        if(this.selectedRows.length === 0){
            this.showToast('Error','Please select records','error');
            return;
        }

        processApprovals({
            workItemIds: this.selectedRows,
            action: action
        })
        .then(()=>{
            this.showToast('Success', action + ' successful','success');
            return refreshApex(this.wiredResult);
        })
        .catch(error=>{
            this.showToast('Error', error.body.message,'error');
        });
    }

    showToast(title,message,variant){
        this.dispatchEvent(
            new ShowToastEvent({
                title,
                message,
                variant
            })
        );
    }
}
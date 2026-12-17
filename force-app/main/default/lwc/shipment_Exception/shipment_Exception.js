import { LightningElement, track } from 'lwc';
import getShipmentExceptions from '@salesforce/apex/ShipmentExceptionController.getShipmentExceptions';
import fetchShipmentData from '@salesforce/apex/ShipmentExceptionController.fetchShipmentData';
import saveSecureBagPhoto from "@salesforce/apex/ShipmentExceptionController.saveSecureBagPhoto";
import saveException from '@salesforce/apex/ShipmentExceptionController.saveException';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class Shipment_Exception extends LightningElement {

    @track stepOne = false;
    @track stepTwo = false;
    @track shippingNote;
    @track shipment;
    @track bags = [];
    @track exceptionId;
    @track isLoading = false;
    @track isPhotoUploaded = false;
    @track initialSBList = [];

    @track customerRemarks = '';
    @track internalRemarks = '';
    @track detectedStage;
    @track detectedLocation;
    @track observationTime;
    @track raisedChannel = 'Internal';

    @track currentStatus = '';
    recordStatus;

    stageOptions = [
        { label: 'Created', value: 'Created' },
        { label: 'Pickup In Progress', value: 'Pickup In Progress' },
        { label: 'Picked Up', value: 'Picked Up' },
        { label: 'Origin Hub', value: 'Origin Hub' },
        { label: 'Transit Hub', value: 'Transit Hub' },
        { label: 'Linehaul Finalised', value: 'Linehaul Finalised' },
        { label: 'Origin Port', value: 'Origin Port' },
        { label: 'Picked Up', value: 'Picked Up' },
        { label: 'Origin Hub', value: 'Origin Hub' },
        { label: 'Transit Port', value: 'Transit Port' },
        { label: 'Destination Port', value: 'Destination Port' },
        { label: 'Destination Hub', value: 'Destination Hub' },
        { label: 'Out for Delivery', value: 'Out for Delivery' },
        { label: 'Undelivered', value: 'Undelivered' },
        { label: 'Delivered', value: 'Delivered' },
        { label: 'Customer Complaint', value: 'Customer Complaint' }
       
    ];

    channelOptions = [
        { label: 'Internal', value: 'Internal' },
        { label: 'Customer', value: 'Customer' },
        { label: 'Application', value: 'Application' }
    ];

    raisedByOptions = [
        { label: 'User', value: 'User' },
        { label: 'Contact', value: 'Contact' }
    ];

    @track recoveredReason;

    recoveredOptions = [
    { label:'Customer Paid (Customer Insurance Claim)', value:'Customer Paid (Customer Insurance Claim)' },
    { label:'BVC Paid (BVC Insurance Claim)', value:'BVC Paid (BVC Insurance Claim)' },
    { label:'BVC Paid (No Insurance / Goodwill)', value:'BVC Paid (No Insurance / Goodwill)' },
    { label:'Customer Paid (No Insurance)', value:'Customer Paid (No Insurance)' },
    { label:'Written Off / Unrecoverable', value:'Written Off / Unrecoverable' }
    ];

    get showRecoveredReason(){
    return this.currentStatus === 'Recovered' || this.currentStatus === 'Closed';
    }

    @track showList = true;
    @track exceptions = [];
    @track searchKey = '';

    columns = [
        {
            label: 'Shipment',
            fieldName: 'Shipping_Note_Number__c',
            type: 'button',
            typeAttributes: {
                label: { fieldName: 'Shipping_Note_Number__c' },
                name: 'edit',
                variant: 'base'
            }
        },
        { label: 'Status', fieldName: 'Status__c' },
        { label: 'Raised By', fieldName: 'Raised_By_Channel__c' },
        { label: 'Stage', fieldName: 'Detected_Stage__c' },
        { label: 'Last Modified', fieldName: 'LastModifiedDate', type: 'date' }
    ];

    issueOptions = [
        { label: 'No Issue', value: 'No Issue' },
        { label: 'Missing', value: 'Missing' },
        { label: 'Bag Damaged', value: 'Bag Damaged' },
        { label: 'Seal Broken', value: 'Seal Broken' },
        { label: 'Seal Mismatch', value: 'Seal Mismatch' },
        { label: 'Package Damaged', value: 'Package Damaged' }
    ];

    connectedCallback() {
        this.loadExceptions();
    }

    loadExceptions(){

        this.isLoading = true;

        getShipmentExceptions()
            .then(result => {
                this.exceptions = result;
            })
            .catch(error => {
                this.showError(error.body.message);
            })
            .finally(() => {
                this.isLoading = false;
            });
    }

    handleNew(){

        this.showList = false;
        this.stepOne = true;
        this.stepTwo = false;
    }

    handleRowAction(event) {

        const actionName = event.detail.action.name;
        const row = event.detail.row;

        if (actionName === 'edit') {

            this.shippingNote = row.Shipping_Note_Number__c;

            this.showList = false;

            this.handleNext();
        }
    }

    handleSearch(event){

        this.searchKey = event.target.value.toLowerCase();

        this.exceptions = this.exceptions.filter(row =>
            row.Shipping_Note_Number__c &&
            row.Shipping_Note_Number__c.toLowerCase().includes(this.searchKey)
        );
    }

    get statusSteps() {

        const statuses = [
            'Reported',
            'Acknowledged',
            'Under Investigation',
            'Confirmed',
            'Recovered',
            'Closed'
        ];

        const currentIndex = statuses.indexOf(this.currentStatus);

        return statuses.map((status, index) => {

            let className = 'status-step';

            if (index < currentIndex) {
                className = 'status-step completed';
            } 
            else if (index === currentIndex) {
                className = 'status-step active';
            }

            return {
                label: status,
                className: className
            };
        });
    }

    isBagDisabled(bag) {
        return this.isClosed || bag.isPhotoUploaded;
    }

    openFileSelector(event) {

        const bagName = event.target.dataset.bag;

        const inputs = this.template.querySelectorAll('.hidden-file-input');

        inputs.forEach(input => {

            if (input.name === bagName) {
                input.click();
            }

        });
    }

    handleStatusClick(event) {

        if(this.recordStatus === 'Closed'){
            this.showError('This exception is closed and cannot be edited.');
            return;
        }

        const selectedStatus = event.currentTarget.dataset.status;

        console.log('Selected Status:', selectedStatus);

        this.currentStatus = selectedStatus;
    }
        
    shippingNoteId;
    shippingNoteNumber;
    isNextDisabled = true;

    handleShipmentLookupUpdate(event) {

        const selectedRecord = event.detail.value;

        if (selectedRecord) {
            this.shippingNoteId = selectedRecord.Id;
            this.shippingNote = selectedRecord.Shipping_Note_Number__c;
            this.isNextDisabled = false;
        } else {
            this.shippingNoteId = null;
            this.shippingNoteNumber = null;
            this.isNextDisabled = true;
        }
    }

    get stepOneClass() {
        return this.stepOne ? 'step active' : 'step completed';
    }

    get stepTwoClass() {
        return this.stepTwo ? 'step active' : 'step';
    }

    handleShippingNoteChange(event) {
        this.shippingNote = event.target.value;
    }

    handleDetectedStageChange(event) {
        this.detectedStage = event.detail.value;
    }

    handleObservationTimeChange(event) {
        this.observationTime = event.target.value;
    }

    handleDetectedLocationChange(event) {
        this.detectedLocation = event.target.value;
    }

    handleChannelChange(event) {
        this.raisedChannel = event.detail.value;
    }

    handleRaisedByChange(event) {
        this.raisedByChannel = event.detail.value;
    }

    handleCustomerRemarksChange(event) {
        this.customerRemarks = event.target.value;
    }

    handleInternalRemarksChange(event) {
        this.internalRemarks = event.target.value;
    }

    handleRecoveredReasonChange(event) {
        this.recoveredReason = event.detail.value;
    }

    get isClosed() {
        return this.recordStatus === 'Closed';
    }

    async handleNext() {
        if (!this.shippingNote) {
            this.showError('Enter Shipping Note Number');
            return;
        }

        this.isLoading = true;

        try {
            const result = await fetchShipmentData({ shippingNoteNumber: this.shippingNote });
            this.shipment = result.shipment;
            console.log('Shipment = ', this.shipment);

            if (!this.shipment) {
                this.showError('Shipment not found');
                return;
            }

            if (result.existingException) {
                const ex = result.existingException;

                this.exceptionId = ex.Id;
                this.currentStatus = ex.Status__c;
                this.recordStatus = ex.Status__c; 

                this.customerRemarks = ex.Customer_Visible_Remarks__c;
                this.internalRemarks = ex.Internal_Remarks__c;
                this.detectedStage = ex.Detected_Stage__c;
                this.observationTime = ex.Observation_Time__c;
                this.raisedChannel = ex.Raised_By_Channel__c;
                this.detectedLocation = ex.Detected_Location__c;
                this.recoveredReason = ex.Recovered_Reason__c;
                this.raisedByChannel = ex.Raised_By__c;
            }
            console.log('existingException = ',this.exceptionId);
            console.log('currentStatus = ',this.currentStatus);

            this.initialSBList = result.bags;
            //this.prepareBags(result.bags);

            this.prepareBags(result.bags, result.bagDetails);
            this.stepOne = false;
            this.stepTwo = true;

        } catch (error) {
            this.showError(error.body?.message || error.message);
        } finally {
            this.isLoading = false;
        }
    }

    prepareBags(bagList, bagDetails) {

        this.bags = [];

        bagList.forEach(bag => {

            const sealName = bag.Seal_Id__r ? bag.Seal_Id__r.Name : '';

            let existingBag = null;

            if (bagDetails && bagDetails.length > 0) {
                existingBag = bagDetails.find(
                    detail => detail.Secure_Bag__c === bag.Id
                );
            }

            this.bags.push({
                Id: bag.Id,
                bagName: bag.Name,
                expectedSeal: sealName,
                actualSeal: existingBag ? existingBag.Actual_Seal_No__c : '',
                issueType: existingBag ? existingBag.Issue_Type__c : 'No Issue',
                remarks: existingBag ? existingBag.Bag_Remarks__c : '',
                isPhotoUploaded: false,
                isDisabled: this.currentStatus === 'Closed'

            });

        });

    }

    handleIssueChange(event) {
        const bagId = event.target.dataset.id;
        const value = event.detail.value;
        this.updateBag(bagId, 'issueType', value);
    }

    handleSealChange(event) {
        const bagId = event.target.dataset.id;
        this.updateBag(bagId, 'actualSeal', event.target.value);
    }

    handleBagRemarks(event) {
        const bagId = event.target.dataset.id;
        this.updateBag(bagId, 'remarks', event.target.value);
    }

    handleUploadFinished(event) {
        const bagId = event.target.dataset.id;
        const uploadedFiles = event.detail.files;

        const contentDocumentIds = uploadedFiles.map(f => f.documentId);

        this.updateBag(bagId, 'fileIds', contentDocumentIds);
        this.updateBag(bagId, 'hasPhoto', true);
    }

    updateBag(bagId, field, value) {
        this.bags = this.bags.map(bag => {
            if (bag.Id === bagId) {
                bag[field] = value;
            }
            return bag;
        });
    }

    //Code for Secure Bag Photo Upload
    uploadSecureBagPhoto(event) {
        this.isLoading = true;
        const file = event.target.files[0];
        let secureBagName = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeSBImage(file)
                    .then((resizedImage) => {
                        this.uploadSBImage(resizedImage,secureBagName);
                    })
                    .catch((error) => {
                        this.showToast('Error', 'Error resizing image.', 'error');
                    });
            };
            reader.readAsDataURL(file);
        } else {
            this.file = undefined;
        }
    }
    

    async uploadSBImage(resizedImage,secureBagName) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }

        await saveSecureBagPhoto({
                fileData: resizedImage,
                secBagName : secureBagName
            }).then((result) => {
                this.isLoading = false;
                if(result){
                    console.log('result : ',result);
                    console.log('this.bags : ',this.bags);
                    for (let i = 0; i < this.bags.length; i++){
                        console.log('Inside for');
                        console.log('Inside for this.bags[i].Name = ',this.bags[i].bagName);
                        console.log('Inside for result.Name = ',result.Name);
                            if(this.bags[i].bagName==result.Name){
                                console.log('Inside If');
                                this.bags[i].isPhotoUploaded = true;             //Remove this for disabling it after image uploaded successfully for non bulkdeliveries
                                this.bags[i].isDisabled = true;
                            }
                    }

                    console.log('this.bags : ',this.bags);

                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: "Secure Bag Photo Uploaded Successfully",
                            variant: "success"
                        })
                    );
                }else{
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Error",
                            message: "Secure Bag Photo Not Uploaded",
                            variant: "error"
                        })
                    );
                }
            }).catch((error) => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Alert",
                        message: "Error in uploading Secure Bag Photo",
                        variant: "warning"
                    })
                );
            }).finally(() => {
                this.isLoading = false;
                this.isLoad = false;
            });

    }

    async resizeSBImage(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const maxWidth = 800;
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    //console.log('In resizeSBImage this.username :'+this.username);
                    //console.log('In resizeSBImage new Date().toLocaleString() :'+new Date().toLocaleString());
                    //console.log('In resizeSBImage this.latitude :'+this.latitude);
                    //console.log('In resizeSBImage this.longitude :'+this.longitude);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    ctx.font = '15px Arial';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
					//ctx.fillText(`Username: ${this.username}`, 10, canvas.height - 60);
					//ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, canvas.height - 45);
                    //ctx.fillText(`Latitude: ${this.latitude}`, 10, canvas.height - 30);
                    //ctx.fillText(`Longitude: ${this.longitude}`, 10, canvas.height - 15);


                    const resizedImage = canvas.toDataURL('image/jpeg', 0.7);
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
        });
    }

    validateBeforeSubmit() {

        if (!this.customerRemarks) {
            throw new Error('Customer Visible Remarks is mandatory');
        }

        if(this.detectedStage == '' || this.detectedStage == undefined || this.detectedStage == null){
            throw new Error('Detected Stage is mandatory');
        }

        if (this.observationTime == '' || this.observationTime == undefined || this.observationTime == null){
            throw new Error('Observation Time is mandatory');  
        }

        if(this.raisedByChannel == '' || this.raisedByChannel == undefined || this.raisedByChannel == null){
            throw new Error('Raised By is mandatory');
        }

        if (this.currentStatus === 'Recovered' && !this.recoveredReason) {
            throw new Error('Recovered Reason is mandatory when status is Recovered');
        }

        let hasIssue = false;

        this.bags.forEach(bag => {

            if (bag.issueType && bag.issueType !== 'No Issue') {
                hasIssue = true;

                if (
                    ['Bag Damaged','Seal Broken','Seal Mismatch','Package Damaged']
                    .includes(bag.issueType)
                    && !bag.isPhotoUploaded
                ) {
                    throw new Error(`Photo mandatory for ${bag.bagName}`);
                }

                if (
                    ['Seal Broken','Seal Mismatch']
                    .includes(bag.issueType)
                    && !bag.actualSeal
                ) {
                    throw new Error(`Actual Seal No required for ${bag.bagName}`);
                }
            }
        });

        if (!hasIssue) {
            throw new Error('Select at least one bag issue');
        }
    }

    async handleSubmit() {

        try {

            this.validateBeforeSubmit();
            this.isLoading = true;
            console.log('here it is after all validations pass');
            console.log('all validations pass this.exceptionId = ',this.exceptionId);
            console.log('here it is after all validations pass this.shipment.Id = ',this.shipment.Id);
            console.log('here it is after all validations pass this.customerRemarks = ',this.customerRemarks);
            console.log('here it is after all validations pass this.internalRemarks = ',this.internalRemarks);
            console.log('here it is after all validations pass this.detectedStage = ',this.detectedStage);
            console.log('here it is after all validations pass this.detectedLocation = ',this.detectedLocation);
            console.log('here it is after all validations pass this.observationTime = ',this.observationTime);
            console.log('here it is after all validations pass this.raisedChannel = ',this.raisedChannel);
            console.log('here it is after all validations pass this.bags = ',this.bags);
            const dto = {
                exceptionId: this.exceptionId,
                shipmentId: this.shipment.Id,
                customerRemarks: this.customerRemarks,
                internalRemarks: this.internalRemarks,
                detectedStage: this.detectedStage,
                detectedLocation: this.detectedLocation,
                observationTime: this.observationTime,
                raisedChannel: this.raisedChannel,
                raisedByChannel: this.raisedByChannel,
                currentStatus: this.currentStatus,
                recoveredReason: this.recoveredReason, 
                shippingNoteNumber: this.shipment.Shipping_Note_Number__c,
                bags: this.bags.map(b => ({
                    bagId: b.Id,                
                    expectedSeal: b.expectedSeal,
                    actualSeal: b.actualSeal,
                    issueType: b.issueType,
                    remarks: b.remarks
                }))
            };
            console.log('Now here calling final apex');
            console.log('Final DTO JSON = ', JSON.stringify(dto));

            const savedId = await saveException({ dtoJson: JSON.stringify(dto) });

            this.exceptionId = savedId;
            this.recordStatus = this.currentStatus;
            
            this.showSuccess('Shipment Exception saved successfully');
            
            
            setTimeout(function () {
                window.location.reload();
            }, 1000);
            
            
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.isLoading = false;
        }
    }

    handleBack(){

        this.stepOne = false;
        this.stepTwo = false;
        this.showList = true;

        this.loadExceptions();
    }

    resetWizard() {
        this.stepOne = true;
        this.stepTwo = false;
        this.shippingNote = null;
        this.shipment = null;
        this.bags = [];
        this.exceptionId = null;
    }

    showError(message) {
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Error',
                message: message,
                variant: 'error'
            })
        );
    }

    showSuccess(message) {
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: message,
                variant: 'success'
            })
        );
    }
}
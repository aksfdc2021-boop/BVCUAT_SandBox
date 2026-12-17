import { LightningElement, api } from 'lwc';
import updateFileLink1 from '@salesforce/apex/CustomerFileUploadController.updateFileLink1';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class CustomerDocumentsFileVaultshipment extends LightningElement {

@api recordId; // passed from parent or flexipage

    acceptedFormats = ['.pdf', '.png', '.jpg', '.docx'];

    handleUploadFinished(event) {
        const uploadedFiles = event.detail.files;
        if (uploadedFiles.length > 0) {
            const fileId = uploadedFiles[0].documentId;

            updateFileLink1({ recordId: this.recordId, contentDocumentId: fileId })
                .then(() => {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: 'Success',
                            message: 'Customer File uploaded successfully.',
                            variant: 'success',
                        })
                    );
                })
                .catch(error => {
                    console.error(error);
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: 'Error',
                            message: 'Error storing file link.',
                            variant: 'error',
                        })
                    );
                });
        }
    }
renderedCallback(){
    console.log('39 recordId :'+this.recordId);
}
}
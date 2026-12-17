import { LightningElement, api } from 'lwc';
import updateFileLink from '@salesforce/apex/FileUploadController.updateFileLink';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class VaultFileUpload extends LightningElement {

@api recordId; // passed from parent or flexipage

    acceptedFormats = ['.pdf', '.png', '.jpg', '.docx'];

    handleUploadFinished(event) {
        const uploadedFiles = event.detail.files;
        if (uploadedFiles.length > 0) {
            const fileId = uploadedFiles[0].documentId;

            updateFileLink({ recordId: this.recordId, contentDocumentId: fileId })
                .then(() => {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: 'Success',
                            message: 'File uploaded and link stored successfully.',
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
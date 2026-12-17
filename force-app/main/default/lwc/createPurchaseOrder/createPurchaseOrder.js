import { LightningElement, track } from 'lwc';
import createCustomerDocuments from '@salesforce/apex/CreatePurchaseOrderController.createCustomerDocuments';
import attachKycFile from '@salesforce/apex/CreatePurchaseOrderController.attachKycFile';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';


export default class createPurchaseOrder extends NavigationMixin(LightningElement) {
    @track isScreen1 = true;
    @track isScreen2 = false;
    hasInitialized = false;
    @track invoices = [];
    purchaseOrderId;
    kycFileId;

    docOptions = [
        { label: 'Invoice', value: 'Invoice' },
        { label: 'Delivery Challan', value: 'Delivery Challan' }
    ];

    connectedCallback() {
     //   this.addInvoice();
        this.resetWizard();
       
    }
   
  

    /* -------------------------------
       SCREEN 1 → CREATE PO
    -------------------------------- */

    handleAddInvoice() {
         if (!this.kycFileId) {
        alert('Please upload KYC document ');
        return;
    }
        const form = this.template.querySelector('lightning-record-edit-form');
        form.submit();
    }

    handleSuccess(event) {
        this.purchaseOrderId = event.detail.id;
        attachKycFile({
        poId: this.purchaseOrderId,
        fileId: this.kycFileId
    });
        this.isScreen1 = false;
        this.isScreen2 = true;
    }

   handleKycUpload(event) {

    const file = event.detail.files[0];

    
    this.kycFileId = file.documentId;

  
    this.kycFile = {
        id: file.documentId,
        name: file.name
    };
}

    /* -------------------------------
       SCREEN 2 → INVOICE LOGIC
    -------------------------------- */
addInvoice() {
    const nextIndex = this.invoices.length + 1;

    this.invoices = [
        ...this.invoices,
        {
            tempId: Date.now(),
            displayIndex: nextIndex, // ⭐ precomputed
            invoiceNo: '',
            invoiceDate: '',
            amount: '',
            docType: '',
            fileId: null
        }
    ];
}

    handleInvoiceChange(event) {
        const id = event.target.dataset.id;
        const field = event.target.dataset.field;
        const value = event.detail?.value || event.target.value;

        this.invoices = this.invoices.map(inv => {
            if (inv.tempId == id) inv[field] = value;
            return inv;
        });
    }

  handleInvoiceFile(event) {

    const rowId = event.target.dataset.id;
    const docId = event.detail.files[0].documentId;

    console.log('Uploaded fileId:', docId);

    this.invoices = this.invoices.map(inv => {
        if (inv.tempId == rowId) {
            return {
                ...inv,
                fileId: docId
            };
        }
        return inv;
    });

    console.log('Invoices after upload:', JSON.stringify(this.invoices));
}
    removeInvoice(event) {
        const id = event.target.dataset.id;
        this.invoices = this.invoices.filter(inv => inv.tempId != id);
    }

    /* -------------------------------
       SAVE INVOICES
    -------------------------------- */

    savePO() {

        for (let inv of this.invoices) {
            if (!inv.invoiceNo || !inv.invoiceDate || !inv.amount || !inv.docType || !inv.fileId) {
                alert('Please complete all invoice details');
                return;
            }
        }

        const payload = this.invoices.map(inv => ({
    invoiceNo: inv.invoiceNo,
    invoiceDate: inv.invoiceDate,
    amount: inv.amount,
    docType: inv.docType,
    fileId: inv.fileId
}));

console.log('Sending payload:', JSON.stringify(payload));

createCustomerDocuments({
    purchaseOrderId: this.purchaseOrderId,
    invoicesJson: JSON.stringify(payload)
})
        .then(() => {
           
             this.dispatchEvent(
        new ShowToastEvent({
            title: 'Success',
            message: 'Purchase Order & Invoices saved successfully',
            variant: 'success'
        })
    );

    // redirect to record
    this[NavigationMixin.Navigate]({
        type: 'standard__recordPage',
        attributes: {
            recordId: this.purchaseOrderId,
            objectApiName: 'Purchase_Order__c',
            actionName: 'view'
        }
    });
        })
       .catch(error => {

    console.error('FULL ERROR →', JSON.stringify(error));

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Save Failed',
                    message: error?.body?.message || 'Unknown error',
                    variant: 'error'
                })
            );
        });
        this.isScreen2 = false;
    }

    handleCancel() {

    this[NavigationMixin.Navigate]({
        type: 'standard__objectPage',
        attributes: {
            objectApiName: 'Purchase_Order__c',
            actionName: 'list'
        },
        state: {
            filterName: 'Recent' // optional
        }
    });
}

    goBack() {
        this.isScreen2 = false;
        this.isScreen1 = true;
    }
    get totalInvoiceValue() {
    return this.invoices
        .reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0)
        .toFixed(2); 
}
resetWizard() {

    this.isScreen1 = true;
    this.isScreen2 = false;

    this.purchaseOrderId = null;
    this.kycFileId = null;
    this.kycFile = null;

    this.invoices = [];

    // add first invoice row again
    this.addInvoice();
}

indexPlusOne(i) {
    return i + 1;
}

}
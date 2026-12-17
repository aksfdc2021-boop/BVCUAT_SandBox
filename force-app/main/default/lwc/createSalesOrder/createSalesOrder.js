import { LightningElement,track } from 'lwc';
import createCustomerDocuments from '@salesforce/apex/CreateSalesOrderController.createCustomerDocuments';
import attachKycFile from '@salesforce/apex/CreateSalesOrderController.attachKycFile';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class CreateSalesOrder extends NavigationMixin(LightningElement) {
    
    @track isScreen1 = true;
    @track isScreen2 = false;
    hasInitialized = false;
    @track invoices = [];
    salesOrderId;
    kycFileId;

    docOptions = [
        { label: 'Invoice', value: 'Invoice' },
        { label: 'Delivery Challan', value: 'Delivery Challan' }
    ];

    connectedCallback() {
        this.addInvoice();
       
    }
   
  

    /* -------------------------------
       SCREEN 1 → CREATE SO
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
        this.salesOrderId = event.detail.id;
        attachKycFile({
        soId: this.salesOrderId,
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
            displayIndex: nextIndex, 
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
    salesOrderId: this.salesOrderId,
    invoicesJson: JSON.stringify(payload)
})
        .then(() => {
           
             this.dispatchEvent(
        new ShowToastEvent({
            title: 'Success',
            message: 'Sales Order & Invoices saved successfully',
            variant: 'success'
        })
    );

    // redirect to record
    this[NavigationMixin.Navigate]({
        type: 'standard__recordPage',
        attributes: {
            recordId: this.salesOrderId,
            objectApiName: 'Sales_Order__c',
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
            objectApiName: 'Sales_Order__c',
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

    this.salesOrderId = null;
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
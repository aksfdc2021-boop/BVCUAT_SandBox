import { LightningElement, api, track, wire } from 'lwc';
import cloneBVC_Quotes from '@salesforce/apex/BVC_AutoGenerateQuoteLinesController.cloneBVC_Quotes';
import checkExistingQuote from '@salesforce/apex/BVC_AutoGenerateQuoteLinesController.checkExistingQuote';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
import { CloseActionScreenEvent } from 'lightning/actions';
import { createRecord } from 'lightning/uiRecordApi';
import FILE_UPLOAD_OBJECT from '@salesforce/schema/ContentVersion';
import getFilteredFinanceContacts from '@salesforce/apex/BVC_AutoGenerateQuoteLinesController.getFinanceContacts';

export default class BvcQuoteForm extends NavigationMixin(LightningElement) {
    @api recordId;
    @track showBVCPriceSlab = false;
    @track showBVCExhibiSHIPPriceSlab = false;
    @api p1;
    @track BusinessType;
    @track BranchId;
    @track BVCService;
    @track TariffPlan;
    @track PackageAmount;
    @track StartDate;
    @track Primary = true;
    @track exbhId;
    @track priceSlab;
    @track priceSlabExhib;
    @track DecisionMaker;
    @track AuthorizedSignatory;
    @track Evaluator;
    @track showTariffAndPackage = false; 
    @track disablePriceSlab = false;
    @track isBranchIdDisabled = false;
    @track QuoteType;
    @track SubrogationStartDate;
    @track SubrogationEndDate;
    @track IsPaymentCollected;
    @track PaymentId
    @track InsuranceBy
    @track showFileUploadScreen = false;
    @track isNextDisabled = false;
    @track showPaymentId = false;
    @track isFileUploaded = false; // Track if file is uploaded
    @track isDisabled = false;
    @track showSubrogationDates = false;
    primaryValue = true;
    showexbition = false;
    spinner = false;
    offButton = false;

    showabove30L=false;
    manualPriceSlab=0;

    @wire(getFilteredFinanceContacts, { accountId: '$recordId' })
    wiredContacts({ error, data }) {
        if (data) {
            this.contacts = data.map(contact => ({
                label: contact.Name,
                value: contact.Id
            }));
        } else if (error) {
            this.contacts = [];
        }
    }

get isPriceSlabDisabled() {
    return this.disablePriceSlab || this.isDisabled;
}

    connectedCallback() {
        this.showexbition = this.BusinessType == 'Exhibition' ? true : false;
    }

    changemanualPriceSlab(event)
    {
        this.manualPriceSlab = event.target.value;
        console.log('Price Slab Manual :'+this.manualPriceSlab);
    }

    handleTypeChange(event) {
        this.QuoteType = event.target.value;
        console.log('Selected Type:', this.QuoteType);
    }

    handleSubrogationStartDate(event) {
        this.SubrogationStartDate = event.target.value;
        console.log('Subrogation Start Date:', this.SubrogationStartDate);
    
        if (this.SubrogationStartDate) {
            let startDate = new Date(this.SubrogationStartDate);
            let endDate = new Date(startDate);
            endDate.setFullYear(startDate.getFullYear() + 1);
            endDate.setDate(endDate.getDate() - 1); // Ensure exactly one year difference
    
            this.SubrogationEndDate = endDate.toISOString().split('T')[0]; // Format YYYY-MM-DD
            console.log('Auto-set Subrogation End Date:', this.SubrogationEndDate);
        }
    }
    
    handleSubrogationStartDate(event) {
        this.SubrogationStartDate = event.target.value;
        console.log('Subrogation Start Date:', this.SubrogationStartDate);
    
        if (this.SubrogationStartDate) {
            let startDate = new Date(this.SubrogationStartDate);
            let endDate = new Date(startDate);
            endDate.setFullYear(startDate.getFullYear() + 1);
            endDate.setDate(endDate.getDate() - 1); // Ensure exactly one year difference
    
            this.SubrogationEndDate = endDate.toISOString().split('T')[0]; // Format YYYY-MM-DD
            console.log('Auto-updated Subrogation End Date:', this.SubrogationEndDate);
    
           
            setTimeout(() => {
                let endDateInput = document.getElementById("endDateInput");
                if (endDateInput) {
                    endDateInput.value = this.SubrogationEndDate;
                    endDateInput.disabled = true; 
                }
            }, 0);
        }
    }
    
    
    
   
    handleIsPaymentCollected(event) {
        this.IsPaymentCollected = event.target.value;
        this.showPaymentId = this.IsPaymentCollected === 'Yes';
        console.log('Payment collected:', this.IsPaymentCollected);
    }
    handlePaymentId(event) {
        this.PaymentId = event.target.value;
        console.log('PaymentId:', this.PaymentId);
    }
    handleInsuranceBy(event){
        this.InsuranceBy = event.target.value;
        console.log('InsuranceBy:', this.InsuranceBy);
        this.showSubrogationDates = (this.InsuranceBy === 'Customer');

    // Clear values if hidden
    if (!this.showSubrogationDates) {
        this.SubrogationStartDate = null;
        this.SubrogationEndDate = null;
    }
    }
 
 // Inside handleBusinessTypeChange
/*handleBusinessTypeChange(event) {
    this.BusinessType = event.target.value;
    this.BVCService = null;
    this.PackageAmount = null;
    this.TariffPlan = null;
    this.IsPaymentCollected = null;

    this.priceSlab = null;
    this.priceSlabExhib = null;

    // Default
    this.showBVCPriceSlab = false;
    this.showBVCExhibiSHIPPriceSlab = false;

    // Conditional logic
    if (this.BusinessType === 'ACR') {
        if (this.BVCService === 'ExhibiSHIP') {
            this.showBVCPriceSlab = false;
            this.showBVCExhibiSHIPPriceSlab = true;
        } else {
            this.showBVCPriceSlab = true;
            this.showBVCExhibiSHIPPriceSlab = false;
        }
    }

    // showabove30L only if slab matches and is visible
    this.showabove30L = this.priceSlab === 'New Package 8 : 30L' && this.showBVCPriceSlab;
}
*/


handleBusinessTypeChange(event) {
    this.BusinessType = event.target.value;

    // Reset dependent values
    this.BVCService = null;
    this.PackageAmount = null;
    this.TariffPlan = null;
    this.IsPaymentCollected = null;

    this.priceSlab = null;
    this.priceSlabExhib = null;

    // Reset UI flags
    this.showBVCPriceSlab = false;
    this.showBVCExhibiSHIPPriceSlab = false;
    this.showabove30L = false;
    this.disablePriceSlab = false;

    /*
     * At this point BVCService is NULL
     * So we only decide visibility based on BusinessType
     * Actual slab logic will run again when BVCService is selected
     */
    if (this.BusinessType === 'ACR') {
        this.showBVCPriceSlab = true;
    }
}




// Inside handleBVCService
/*handleBVCService(event) {
    this.BVCService = event.target.value;

    this.showTariffAndPackage = this.BVCService === 'eSHIP' || this.BVCService === 'BATH';
    this.disablePriceSlab = this.BVCService === 'eSHIP';

    // Set branch ID and pricing slab for eSHIP ACR
    if (this.BVCService === 'eSHIP' && this.BusinessType === 'ACR') {
        this.priceSlab = 'Package eSHIP';
        this.priceSlabExhib = null;
        this.BranchId = 'a3m5g000000IIygAAG';
        this.isBranchIdDisabled = true;
    } else {
        this.priceSlab = null;
        this.priceSlabExhib = null;
        this.isBranchIdDisabled = false;
    }

    // Reset for Non ACR
    if (this.BusinessType === 'Non ACR') {
        this.priceSlab = null;
        this.priceSlabExhib = null;
    }

    // Default
    this.showBVCPriceSlab = false;
    this.showBVCExhibiSHIPPriceSlab = false;

    // ACR logic
    if (this.BusinessType === 'ACR') {
        if (this.BVCService === 'ExhibiSHIP') {
            this.showBVCExhibiSHIPPriceSlab = true;
        } else {
            this.showBVCPriceSlab = true;
        }
    }

    this.showabove30L = this.priceSlab === 'New Package 8 : 30L' && this.showBVCPriceSlab;
} */

handleBVCService(event) {
    this.BVCService = event.target.value;

    this.showTariffAndPackage =
        this.BVCService === 'eSHIP' || this.BVCService === 'BATH';

    // RESET
    this.disablePriceSlab = false;
    this.isBranchIdDisabled = false;

    // 🔒 Disable Price Slab for eSHIP + ACR
    if (this.BVCService === 'eSHIP' && this.BusinessType === 'ACR') {
        this.disablePriceSlab = true;
        this.priceSlab = 'Package eSHIP';
        this.priceSlabExhib = null;
        this.BranchId = 'a3m5g000000IIygAAG';
        this.isBranchIdDisabled = true;
    } else {
        this.priceSlab = null;
        this.priceSlabExhib = null;
    }

    // Visibility logic
    this.showBVCPriceSlab = false;
    this.showBVCExhibiSHIPPriceSlab = false;

    if (this.BusinessType === 'ACR') {
        if (this.BVCService === 'ExhibiSHIP') {
            this.showBVCExhibiSHIPPriceSlab = true;
        } else {
            this.showBVCPriceSlab = true;
        }
    }

    this.showabove30L =
        this.priceSlab === 'New Package 8 : 30L' && this.showBVCPriceSlab;
}




    changeBranchId(event) {
        this.BranchId = event.target.value;
    }

    changeExbh(event) {
        this.exbhId = event.target.value;
    }

    dateChange(event) {
        this.StartDate = event.target.value;
       
       
        const today = new Date();
        
       
        const minDate = new Date(today);
        minDate.setMonth(minDate.getMonth() - 1);

      
        const maxDate = new Date(today);
        maxDate.setMonth(maxDate.getMonth() + 1);

       
        const selectedDate = new Date(this.StartDate);

       
        if (selectedDate < minDate || selectedDate > maxDate) {
            this.showToast('Error', 'Start Date must be within one month past or future from today.', 'error');
            this.StartDate = null; 
        }
        console.log('Start Date:' +this.StartDate);
    }

    changePriceslab(event) {
        this.priceSlab = event.target.value;
        console.log('79 price Slab :'+this.priceSlab);
        this.showabove30L = this.priceSlab=='New Package 8 : 30L'?true:false;
    }

    handleDecisionMakerChange(event) {
        this.DecisionMaker = event.target.value;
    }

    handleAuthorizedSignatoryChange(event) {
        this.AuthorizedSignatory = event.target.value;
    }

    handleEvaluatorChange(event) {
        this.Evaluator = event.target.value;
    }
     

    handleTariffPlan(event) {
        this.TariffPlan = event.target.value;
    }
    
    handlePackageAmount(event) {
        this.PackageAmount = event.target.value;
    }


    checkQuote() {
        this.offButton = true;
        this.isDisabled = true;
        checkExistingQuote({
            AcId: this.recordId,
            BusinessType: this.BusinessType,
            bvcService: this.BVCService,
            priceSlab: this.priceSlab
        }).then(res => {
            if (res === 'no quotes') {
                this.offButton = true;
                this.saveQuote();
            } else {
                if (this.BusinessType === 'ACR') {
                    this.showToast('Error', 'Quote with ' + this.BusinessType + ' and ' + this.priceSlab + ' already Exists', 'error');
                } else {
                    this.showToast('Error', 'Quote with ' + this.BusinessType + ' and ' + this.BVCService + ' already Exists', 'error');
                }
                this.offButton = false;
            }
        }).catch(err => {
            this.showToast('Error', 'Error: ' + err, 'error');
        });
    }

    saveQuote(event) {
        this.spinner = true;
        console.log('this.manualPriceSlab :'+this.manualPriceSlab);
        console.log('Save Quote Parameters:', {
            recordId: this.recordId,
            BusinessType: this.BusinessType,
            BranchId: this.BranchId,
            BVCService: this.BVCService,
            StartDate: this.StartDate,
            Primary: this.Primary,
            exbhId: this.exbhId,
            priceSlab: this.priceSlab,
            priceSlabExhib:this.priceSlabExhib,
            DecisionMaker: this.DecisionMaker,
            AuthorizedSignatory: this.AuthorizedSignatory,
            TariffPlan: this.TariffPlan,
            PackageAmount: this.PackageAmount,
            Evaluator: this.Evaluator,
            manualPriceSlab: this.manualPriceSlab,
            InsuranceBy: this.InsuranceBy
        });

      
        if (!this.AuthorizedSignatory) {
            this.showToast('Error', 'Customer Authorized Signatory is required.', 'error');
            this.offButton = false;
            this.spinner = false;
            this.isDisabled = false;

            return;
        }

        if (!this.DecisionMaker) {
            this.showToast('Error', 'Decision Maker is required.', 'error');
            this.offButton = false;
            this.spinner = false;
            this.isDisabled = false;
            return;
        }

   /*    const validExhibiSlabs = [
    'Package ExhibiSHIP 2.5 L',
    'Package ExhibiSHIP 5 L',
    'Package ExhibiSHIP 7.5 L',
    'Package ExhibiSHIP 10 L'
];

if (
    this.BVCService === 'ExhibiSHIP' &&
    !validExhibiSlabs.includes((this.priceSlab || '').trim())
) {
    this.showToast('Error', 'Valid ExhibiSHIP Price Slab is required.', 'error');
    this.offButton = false;
    this.spinner = false;
    this.isDisabled = false;
    return;
}
*/

        if ((this.BVCService === 'eSHIP') && (!this.TariffPlan || !this.PackageAmount || this.PackageAmount == '--None--')) {
            this.showToast('Error', 'Tariff Plan and Package Amount are required for eSHIP or BATH service.', 'error');
            this.offButton = false;
            this.spinner = false;
            this.isDisabled = false;

            return;
        }
       

        if ((this.BVCService === 'eSHIP' || this.BVCService === 'BATH') && (this.BusinessType==='Non ACR')) {
            this.showToast('Error', 'Cannot Create eSHIP Quote for Non-ACR', 'error');
            this.offButton = false;
            this.spinner = false;
            this.isDisabled = false;

            return;
        }
       
        if (this.BusinessType === 'ACR' && (!this.priceSlab) && (this.BVCService !== 'eSHIP' && this.BVCService !== 'BATH')) {
            this.showToast('Error', 'Price Slab Missing.', 'error');
            this.offButton = false;
            this.spinner = false;
            this.isDisabled = false;

            return;
        }
        if(this.manualPriceSlab==null || this.manualPriceSlab=='' || this.manualPriceSlab== '--None--')
        {
            this.manualPriceSlab = 0;
        }
        if(this.manualPriceSlab>0 && this.manualPriceSlab < 2000000)
        {
            this.showToast('Error', 'Contract Amount Below 2000000 Not Allowed.', 'error'); 
            this.offButton = false;
            this.spinner = false;  
            this.isDisabled = false;
         
            return; 
        }
        if(this.IsPaymentCollected === 'No' && this.BusinessType ==='ACR')
            {
                this.showToast('Error', 'Quote cannot be Created for If payment Colleted in No.', 'error'); 
                this.offButton = false;
                this.spinner = false;  
                this.isDisabled = false;
         
                return; 
            }
            if (this.IsPaymentCollected === 'Yes' && this.BusinessType === 'ACR' && (!this.PaymentId || this.PaymentId.trim() === '')) {
                this.showToast('Error', 'Please add the Payment Id.', 'error'); 
                this.offButton = false;
                this.spinner = false;   
                this.isDisabled = false;
        
                return; 
            }
            if (!this.IsPaymentCollected ) {
                this.showToast('Error', 'Please add Is Payment Collected.', 'error'); 
                this.offButton = false;
                this.spinner = false;    
                this.isDisabled = false;
       
                return; 
            }
            if ((!this.QuoteType) || this.QuoteType === null ||this.QuoteType ==='--None--') {
                this.showToast('Error', 'Please Fill The Quote Type.', 'error'); 
                this.offButton = false;
                this.spinner = false;  
                this.isDisabled = false;
         
                return; 
            }
          if (!this.SubrogationStartDate && this.InsuranceBy ==='Customer') {
                this.showToast('Error', 'Please Add Subrogation Start Date.', 'error'); 
                this.offButton = false;
                this.spinner = false;    
                this.isDisabled = false;
       
                return; 
            } 

            if ((!this.InsuranceBy) || this.InsuranceBy === null ||this.InsuranceBy ==='--None--') {
                this.showToast('Error', 'Please Fill The Insurance By Value.', 'error'); 
                this.offButton = false;
                this.spinner = false;   
                this.isDisabled = false;
        
                return; 
            }
          
            
const allowedBranchIds = [
    'a3m5g000000Hn5YAAS',
    'a3m5g000000Hn5ZAAS',
    'a3m5g000000Hn5bAAC',
    'a3m5g000000Hn5cAAC',
    'a3m5g000000Hn5dAAC',
    'a3m5g000000Hn5eAAC',
    'a3m5g000000Hn5gAAC',
    'a3m5g000000Hn5oAAC',
    'a3m5g000000Hn5pAAC',
    'a3m5g000000Hn5qAAC',
    'a3m5g000000Hn5sAAC',
    'a3m5g000000Hn5uAAC',
    'a3m5g000000Hn5vAAC',
    'a3m5g000000Hn5wAAC',
    'a3m5g000000Hn5xAAC',
    'a3m5g000000Hn5yAAC',
    'a3m5g000000Hn62AAC',
    'a3m5g000000Hn63AAC',
    'a3m5g000000Hn65AAC',
    'a3m5g000000Hn67AAC',
    'a3m5g000000Hn69AAC',
    'a3m5g000000Hn6AAAS',
    'a3m5g000000IHvXAAW',
    'a3m5g000000IIh5AAG',
    'a3m5g000000IIyfAAG',
    'a3m5g000000IJM8AAO',
    'a3m5g000000IJSVAA4',
    'a3m5g000000IKoeAAG',
    'a3m5g000000ILBFAA4',
    'a3mJ1000000Xa9fIAC',
    'a3m5g000000Hn5rAAC',
    'a3m5g000000Hn64AAC',
    'a3m5g000000Hn5kAAC'
];


if (!allowedBranchIds.includes(this.BranchId) && this.priceSlab === 'Package 1 : 30K') {
    this.showToast(
        'Error',
        'Cannot create Quote for selected Branch with Package 1 : 30K.',
        'error'
    );
    this.offButton = false;
    this.spinner = false;
    this.isDisabled = false;
    return;
}



            
        if (this.BusinessType && this.BVCService && this.BranchId  && this.StartDate && (this.manualPriceSlab == 0 || this.manualPriceSlab>=2000000) ) {
            cloneBVC_Quotes({
                acId: this.recordId,
                BusinessType: this.BusinessType,
                BranchId: this.BranchId,
                BVCService: this.BVCService,
                StartDate: this.StartDate,
                Primary: this.Primary,
                exbhId: this.exbhId,
                priceSlab: this.priceSlab,
                priceSlabExhib:this.priceSlabExhib,
                DecisionMaker: this.DecisionMaker,
                AuthorizedSignatory: this.AuthorizedSignatory,
                Evaluator: this.Evaluator,
                manualPriceSlab: this.manualPriceSlab,
                TariffPlan: this.TariffPlan,
                PackageAmount: this.PackageAmount,
                QuoteType: this.QuoteType,
                SubrogationStartDate: this.SubrogationStartDate,
                SubrogationEndDate: this.SubrogationEndDate,
                IsPaymentCollected: this.IsPaymentCollected,
                PaymentId: this.PaymentId,
                InsuranceBy:this.InsuranceBy

            })
            .then(res => {
                console.log('473 Got Results');
                console.log('473 Result :'+JSON.stringify(res));
                let results = res;
                let resArray = results.split(",");
                console.log('477 resArray :'+resArray);
                let errorMessage='';
                for(let i=0;i<resArray.length;i++)
                {
                    console.log(''+i+' : '+resArray[i]);
                }
                if(resArray[0]=='Error')
                {
                    errorMessage = JSON.stringify(res);
                    this.showToast('Error', errorMessage , 'error');
                }
                if(resArray[0]=='Success')
                {
                    this.newQuoteRecordId = resArray[1];
                    this.showFileUploadScreen = true;
                    this.isNextDisabled = true;
                }
                // if()
                /*
                if (res['quote only']) {
                    recordId = res['quote only'];
                } else if (res['success']) {
                    recordId = res['success'];
                }
                

                if (recordId) {
                    this.newQuoteRecordId = recordId.Id;
                  //  this.showToast('Success', 'Quote Details Saved, Please upload File. ' + recordId.Name, 'success');
                    this.showFileUploadScreen = true;
                    this.isNextDisabled = true;


                   
                } else {
                    this.showToast('Error', 'imran Error creating quote: ' + error.body.message, 'error');
                }
                */
            })
            .catch(err => {
                console.log('498 Got Error');
                this.showToast('Error', 'Error: ' + err, 'error');
            })
            .finally(() => {
                this.offButton = false;
                this.spinner = false;
               // this.isNextDisabled = false;

            });
        } else {
            this.showToast('Error', 'Fill All Missing values.', 'error');
            this.offButton = false;
            this.spinner = false;
            this.isNextDisabled = false;
            this.isDisabled = false;


        }
    }

    handleFileUploadSuccess(event) {
        const uploadedFile = event.detail.files[0];
       
        if (uploadedFile && uploadedFile.documentId) {
            this.showToast('Success', 'File Uploaded Successfully.', 'success');
            this.isFileUploaded = true;
    
            // Link the uploaded file to the new record
            this.linkFileToRecord(uploadedFile.documentId, this.newQuoteRecordId);
        } else {
            this.showToast('Error', 'File upload failed.', 'error');
           
        }
    }

    handleSubmit(event) {
        
        if (!this.isFileUploaded && this.InsuranceBy ==='Customer') {
            
            this.showToast('Error', 'Please upload a file before saving.', 'error');
            return;
        }
    
        if (!this.newQuoteRecordId) {
            this.showToast('Error', 'Quote record not found. Please try again.', 'error');
            return;
        }
    
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.newQuoteRecordId,
                objectApiName: 'BVCQuote__c',
                actionName: 'view'
            }
        });
    }

    handleFileUploadError(event) {
        this.showToast('Error', 'Error uploading the file.', 'error');
    }

    linkFileToRecord(documentId, recordId) {
        // Create a ContentDocumentLink to associate the file with the record
        const fields = {
            ContentDocumentId: documentId,
            LinkedEntityId: recordId, // Link to the newly created record
            ShareType: 'V' // View permissions for the file
        };

        const contentDocLinkRecord = {
            apiName: 'ContentDocumentLink',
            fields: fields
        };
        createRecord(contentDocLinkRecord)
        .then(() => {
            this.showToast('Success', 'File linked to record successfully.', 'success');
        })
        .catch(error => {
          //  this.showToast('Error', 'Error linking file to record: ' + error.body.message, 'error');
        });
}

    showToast(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({
                title: title,
                message: message,
                variant: variant,
            }),
        );
    }

    handleSuccess(event) {
        this.isNextDisabled = true;
        const createdRecordId = event.detail.id;
        console.log('save1 :' + createdRecordId);
        console.log('this.recordId :' + this.recordId);
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: 'Quote Record created successfully.',
                variant: 'success',
            }),
        );
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.recordId,
                objectApiName: 'BVCQuote__c',
                actionName: 'view'
            }
        });
    }

    
}
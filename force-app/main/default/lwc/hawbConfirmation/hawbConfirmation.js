import { LightningElement,track,wire } from 'lwc';
import fetchShipments from '@salesforce/apex/hawbConfirmationController.fetchShipmentsByMAWB';
import updateMawbStatusBulk from '@salesforce/apex/hawbConfirmationController.updateMawbStatusBulk';
import isUserAllowed from '@salesforce/apex/hawbConfirmationController.isUserAllowed';
import { NavigationMixin } from 'lightning/navigation';



import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class HawbConfirmation extends NavigationMixin(LightningElement) {
    
    @track isAuthorized = false;
    @track mawb;
    @track selectedPartner;
    @track shipments = [];
    isLoading = false;
    @track totalWeight = 0;
    @track totalPkgs = 0;
    @track totalValue = 0;

       partnerOptions = [
        { label: 'FedEx', value: 'FEDEX' },
        { label: 'DHL', value: 'DHL' },
        { label: 'UPS', value: 'UPS' }
      ];


       connectedCallback() {
     
        isUserAllowed()
            .then(result => {
                this.isAuthorized = result;
                this.isLoaded = true;
            })
            .catch(error => {
                console.error(error);
                this.isAuthorized = false;
                this.isLoaded = true;
            });
   
       
    }
    get totalRecords() {
    return this.shipments ? this.shipments.length : 0;
}
    handleMawbChange(event){
         this.mawb =event.detail.value;
    }
     handlePartnerChange(event) {
        this.selectedPartner = event.detail.value;
       
    }
    
    handleSearch(){
        
         if (!this.mawb || !this.selectedPartner) {
        this.showToast('Error', 'Enter MAWB number and Partner Details', 'error');
        return;
    }

         fetchShipments({
            mawb: this.mawb,
            partner: this.selectedPartner
          
        })
        .then(result => {

              if (result.length === 0) {

                this.shipments = [];

                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'No Records Found',
                        message: `No data for Partner: ${this.selectedPartner}, MAWB: ${this.mawb}`,
                        variant: 'warning'
                    })
                );

    } else {
         
        console.log(' Full Apex Result:', JSON.stringify(result));

            this.shipments = result.map(item => {
                return {
                    id: item.Id,
                    name: item.Name,
                    hawbNo : item.HAWB_No__c|| '',
                    grNo : item.Invoice_Number_Ieship__c|| '',
                    value : item.Tot_Chgs__c|| '',
                    Description : item.Multi_Product_Description__c || '',
                    pkgs : item.Pkgs__c|| '',
                    Netwt : item.Net_Weight__c|| '',
                    shipper: item.Shipper_Name_TMS__r?.Name || '',
                    consignee: item.consignee_Address_Book__r?.Name || '', 
                    destination: item.Destination_Airport__c,
                    products: item.Product__r?.Name || '',
                    weight: item.Gr_Wt_and_UOM_By_default_its_KGS__c || 0,
                    status : item.IEShip_Status__c || '',
                    mawbcomplete : item.MAWB_COMPLETE_YN__c ? 'Y' : 'N',
                    mawbClass: item.MAWB_COMPLETE_YN__c ? 'badge-yes' : 'badge-no',
                    selected: false
                };
            });

    }
             
        })
        .catch(error => {
            console.error(error);
        });

    }

    handleCheckboxChange(event) {
        const recordId = event.target.dataset.id;
        const isChecked = event.target.checked;

        this.shipments = this.shipments.map(row => {
            if (row.id === recordId) {
                return {
                    ...row,
                    selected: isChecked,
                    mawbcomplete: isChecked ? 'Y' : 'N',
                    mawbClass: isChecked ? 'badge-yes' : 'badge-no'
                };
            }
            return row;
        });
        this.calculateTotals();
}
handleSelectAll() {

    const allSelected = this.shipments.every(row => row.selected);

    this.shipments = this.shipments.map(row => {
        return {
            ...row,
            selected: !allSelected,
            mawbcomplete: !allSelected ? 'Y' : 'N',
            mawbClass: !allSelected ? 'badge-yes' : 'badge-no'
        };
    });
    this.calculateTotals();
}

calculateTotals() {

    let weight = 0;
    let pkgs = 0;
    let value = 0;

    this.shipments.forEach(row => {
        if (row.selected) {
            weight += Number(row.weight) || 0;
            pkgs += Number(row.pkgs) || 0;
            value += Number(row.value) || 0;
        }
    });

    this.totalWeight = weight;
    this.totalPkgs = pkgs;
    this.totalValue = value;
}
handleSave() {

    const selectedIds = this.shipments
        .filter(row => row.selected)
        .map(row => row.id);

    if (selectedIds.length === 0) {
        alert('Please select at least one record');
        return;
    }

    
    this.isLoading = true;

    updateMawbStatusBulk({ shipmentIds: selectedIds })
        .then(() => {
            this.showToast('Success', 'Records updated', 'success');
        })
        .catch(error => {
            console.error(error);
            this.showToast('Error', 'Update failed', 'error');
        })
        .finally(() => {
            
            this.isLoading = false;
        });
}

handleProceed() {

    if (!this.mawb) {
        this.showToast('Error', 'Enter MAWB number', 'error');
        return;
    }
    if(!this.selectedPartner){
         this.showToast('Error', 'Enter partner', 'error');
        return;
    }
  
    this[NavigationMixin.Navigate]({
        type: 'standard__navItemPage',
        attributes: {
            apiName: 'MAWB_Finalization'
        },
        state: {
            c__mawb: this.mawb, 
            c__partner : this.selectedPartner
            
        }
    });
}
handleCancel() {
   
    this.mawb = '';
    this.selectedPartner = '';
  
    this.shipments = [];

    this.isSearched = false;
}
handleClear() {
   
    this.mawb = '';
    this.selectedPartner = '';
    this.isSearched = false;
    this.shipments = [];
}


showToast(title, message, variant) {
    const event = new ShowToastEvent({
        title: title,
        message: message,
        variant: variant
    });
    this.dispatchEvent(event);
}

}
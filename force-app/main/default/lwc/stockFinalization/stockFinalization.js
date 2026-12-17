import { LightningElement ,track,api,wire } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import savePdf from '@salesforce/apex/StockFinalizationController.savePdf';
import fetchShipments from '@salesforce/apex/StockFinalizationController.fetchShipmentsByMAWB';
import fetchDocuments from '@salesforce/apex/StockFinalizationController.fetchDocuments';
import sendShipments from '@salesforce/apex/StockFinalizationController.sendShipments';
import draftShipments from '@salesforce/apex/StockFinalizationController.draftSave';
import fetchPorts from '@salesforce/apex/StockFinalizationController.getPorts';
import CustomCompletion from '@salesforce/apex/StockFinalizationController.CustomCompletion';
import generateShipmentCSV from '@salesforce/apex/StockFinalizationController.generateShipmentCSV';
import removeHawbBulk from '@salesforce/apex/StockFinalizationController.removeHawbBulk';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { CurrentPageReference } from 'lightning/navigation';
import getFinalizedShipments from '@salesforce/apex/StockFinalizationController.getFinalizedShipments';
import getMawbIdByNumber from '@salesforce/apex/StockFinalizationController.getMawbIssue';
import fetchDocumentsWIthTc from '@salesforce/apex/StockFinalizationController.fetchDocumentsWIthTc';
import updateMawbIssueDetails from '@salesforce/apex/StockFinalizationController.updateMawbIssueDetails';
import generateExcel from '@salesforce/apex/StockFinalizationController.generateExcel';
import isUserAllowed  from '@salesforce/apex/StockFinalizationController.isUserAllowed';




export default class StockFinalization extends NavigationMixin(LightningElement){
   
    @track isAuthorized = false;
    @track shipments = [];
    @api mawbId;
    @track chargeableWeight =0;
    @track totalWeight = 0;
    @track totalPkgs = 0;
    @track totalValue = 0;
    @track selectedCount = 0;
    @track selectedPartner;
    @track mawb;
    @track selectedRows = [];
    @track print = false;
    @track selectedPort ;
    @track selectedPortName ;
    @track portOptions = [];
    @track isLoading = false;
    @track currentStatus = 'Draft'; 
    @track pathItems = [];
    showMawbDetails = false;
    @track mawbData;
    @track productDescripton ;
    @track handlingInfo ;
    @track remark;  
    @track otherInfo;
    @track AccountInfo;
    @track Hscode;
    @track mawbRecId;
    @track FreightType;


     partnerOptions = [
        { label: 'FedEx', value: 'FEDEX' },
        { label: 'DHL', value: 'DHL' },
        { label: 'UPS', value: 'UPS' }
    ];

    statusSteps = [
                    'Draft',
                    'Sent',
                    'Partner Email',
                    'Customs',
                    'Custom Completion'
    ];

    freightOptions=[
         { label: 'Prepaid', value: 'Prepaid' },
        { label: 'Collect', value: 'Collect' },
    ];

updatePath() {

    const currentIndex = this.statusSteps.indexOf(this.currentStatus);

    this.pathItems = this.statusSteps.map((step, index) => {

        let className = 'slds-path__item slds-is-incomplete';

        if (index < currentIndex) {
            className = 'slds-path__item slds-is-complete';
        } else if (index === currentIndex) {
            className = 'slds-path__item slds-is-active';
        }

        return {
            label: step,
            className: className
        };
    });
}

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



        this.loadPorts();
        this.currentStatus = 'Draft';   
        this.updatePath(); 
         this.calculateTotals();

          
       
    }
    get shipperWithAddress() {
    if (!this.mawbData) return '';

    const name = this.mawbData.Shipper__r.Name || '';
    const address = this.mawbData.Shipper_Address__c || '';

    return address ? `${name}, ${address}` : name;
}

get isNotDHL() {
    return this.selectedPartner !== 'DHL';
}
get isDHL() {
    return this.selectedPartner === 'DHL';
}
get consigneeWithAddress() {
    if (!this.mawbData) return '';

    const name = this.mawbData.Consignee__r.Name || '';
    const address = this.mawbData.Consignee_Address__c || '';

    return address ? `${name}, ${address}` : name;
}

get portCodeWithName() {
    if (!this.mawbData) return '';

    const name = this.mawbData.Port_Code__r.Name || '';
    const address = this.mawbData.Port_Name__c || '';

    return address ? `${name}- ${address}` : name;
}
   get totalRecords() {
    return this.shipments ? this.shipments.length : 0;
}

@wire(CurrentPageReference)
getStateParameters(currentPageReference) {
    if (currentPageReference) {
        this.mawb = currentPageReference.state.c__mawb;
        this.selectedPartner = currentPageReference.state.c__partner;
    }
}

/*
@wire(CurrentPageReference)
setCurrentPageReference(pageRef) {
    if (pageRef) {
        this.resetState(); 
    }
} */

@wire(getFinalizedShipments, { mawb: '$mawb',partner:'$selectedPartner' })
wiredData({ data, error }) {
    if (data) {
        this.shipments = data;
    } else if (error) {
        console.error(error);
    }
    this.handleSearch();
}
    loadPorts() {
    fetchPorts()
            .then(data => {
                this.portOptions = data.map(item => ({
                    label: item.Name,
                    value: item.Id
                }));
            })
            .catch(error => {
                console.error('Error fetching ports', error);
            });
    }
    
    handlePartnerChange(event) {
        this.selectedPartner = event.detail.value;
       
    }
    handlePortChange(event) {
    this.selectedPort = event.detail.value;
     const selected = this.portOptions.find(
        item => item.value === this.selectedPort
    );

    this.selectedPortName = selected ? selected.label : '';
}
    handleMawbChange(event){
        this.mawb =event.detail.value;
    }

    get headerText() {
    console.log('Partner:', this.selectedPartner);
    console.log('MAWB:', this.mawb);
    return `${this.selectedPartner || '---'} / MAWB: ${this.mawb || '---'}`;
}

  
    handleSelectAll(event) {
    const isChecked = event.target.checked;

    this.shipments = this.shipments.map(row => {
        return {
            ...row,
            selected: isChecked
        };
    });

    this.calculateTotals();
}
    handleRowSelect(event) {
         const index = event.target.dataset.index;
        const isChecked = event.target.checked;

        this.shipments[index].selected = isChecked;

        this.selectedRows = this.shipments.filter(row => row.selected);

        this.shipments = [...this.shipments];

        this.calculateTotals();
    }

    // Weight change
    handleWeightChange(event) {
        const index = event.target.dataset.index;
        this.shipments[index].weight = parseFloat(event.target.value) || 0;

        this.calculateTotals();
    }

calculateTotals() {

    if (!this.shipments || this.shipments.length === 0) {
        this.totalWeight = 0;
        this.totalPkgs = 0;
        this.totalValue = 0;
        this.selectedCount = 0;
        return;
    }

    let totalWeight = 0;
    let totalPkgs = 0;
    let totalValue = 0;

    this.shipments.forEach(row => {
        totalWeight += Number(row.weight) || 0;
        totalPkgs += Number(row.Pkgs) || 0;
        totalValue += Number(row.value) || 0;
    });

    this.totalWeight = totalWeight.toFixed(3);
    this.totalPkgs = totalPkgs;
    this.totalValue = totalValue.toFixed(2);
    this.selectedCount = this.shipments.length;

    // keep in sync
    this.selectedRows = this.shipments;

    this.chargeableWeight = Math.round(this.totalWeight);
}

    //  Search 
    handleSearch() {

        getMawbIdByNumber({ mawbNumber: this.mawb })
            .then(result => {

                if (result) {
                     this.mawbData = result;
                     console.log('mawb issue data'+ this.mawbData);
                    this.mawbId = result.Id;   
                    this.showMawbDetails = true;

                } else {
                    this.mawbId = null;
                    this.showMawbDetails = false;
                }
            })
            .catch(error => {
                console.error(error);
            });



        fetchShipments({
            mawb: this.mawb,
            partner: this.selectedPartner,
            port: this.selectedPort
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
                    masterAwbId: item.MAWB__r.Id,
                    hawbNo : item.HAWB_No__c|| '',
                    GRNO : item.GR_No__c|| '',
                    value : item.Tot_Chgs__c|| '',
                    Description : item.Multi_Product_Description__c || '',
                    Pkgs : item.Pkgs__c|| '',
                    Netwt : item.Net_Weight__c|| '',
                    ports: item.Port_Code__r.Name,
                    shipper: item.Shipper_Name_TMS__r?.Name || '',
                    consignee: item.Consignee_Address_Book__r?.Name || '',
                    destination: item.Destination_Airport__c,
                    products: item.Product__r?.Name || '',
                    weight: item.Gr_Wt_and_UOM_By_default_its_KGS__c || 0,
                    status : item.IEShip_Status__c || '',
                    selected: true
                };
            });
         
              this.calculateTotals();
    }
             
        })
        .catch(error => {
            console.error(error);
        });

     
}

    //  Draft Save
    handleDraftSave(event) {
       
     const selectedIds = this.shipments.map(row => row.id);

        if (!selectedIds.length) {
            this.showToast('Error', 'No shipments available', 'error');
            return;
        }

       
        const shipData = this.shipments.map(row => ({
            shipmentId: row.id,
            weight: row.weight
        }));

        console.log('@@shipmentData:', JSON.stringify(shipData));
        draftShipments({shipmentData: JSON.stringify(shipData) })
            .then(() => {
                this.showToast('Success', 'Draft save successful', 'success');
                this.handleStatusUpdate(selectedIds, 'Draft');
                // this.clearSelection();
            })
            .catch(error => {
                console.error(error);
            });

         this.currentStatus = 'Draft';
          this.updatePath();
        
    }

    //  Send
    handleSend(event) {

           const selectedIds = this.shipments.map(row => row.id);

            if (!selectedIds.length) {
                this.showToast('Error', 'Select at least one shipment', 'error');
                return;
            }
            const shipData = this.shipments.map(row => ({
                    shipmentId: row.id,
                    weight: row.weight
                }));

            console.log('@@shipmentData:', JSON.stringify(shipData));

            this.isLoading = true;
        
            setTimeout(() => {

                sendShipments({ shipmentData: JSON.stringify(shipData) })
                    .then(() => {
                        this.showToast('Success', 'Sent successfully', 'success');
                        this.handleStatusUpdate(selectedIds, 'Send');
                        this.handleSaveMawbDetails();
                        this.resetState();
                         
                    })
                    .catch(error => {
                        console.error(error);
                        this.showToast('Error', 'Something went wrong', 'error');
                    })
                    .finally(() => {
                        this.isLoading = false;
                    });

            }, 0);
    
    this.currentStatus = 'Send';
     this.updatePath();
}

handleSaveMawbDetails() {

    if (!this.mawbId) {
        this.showToast('Error', 'Master issue Record Not Found', 'error');
        return;
    }

        updateMawbIssueDetails({
            mawbId: this.mawbId,
            handlingInfo: this.handlingInfo,
            otherInfo: this.otherInfo,
            accountInfo: this.AccountInfo,
            hsCode: this.Hscode,
            remark: this.remark,
            productDescription: this.productDescripton,
            freightType : this.FreightType
        })
        .then(() => {
            this.showToast('Success', 'MAWB issue record updated successfully', 'success');
        })
        .catch(error => {
            console.error(error);
            this.showToast('Error', 'Update failed', 'error');
        });
}

  
  handlePrint() {
   
    const selectedIds = this.shipments.map(row => row.id);

    if (!this.mawb) {
        this.showToast('Error', 'MAWB is missing', 'error');
        return;
    }

    fetchDocuments({ mawb: this.mawb })
        .then(docIds => {

            if (!docIds.length) {
                this.showToast('Error', 'No documents found. Please Send first.', 'error');
                return;
            }

            
            docIds.forEach(docId => {
                window.open(`/sfc/servlet.shepherd/document/download/${docId}`, '_blank');
            });

        })
        .catch(error => {
            console.error(error);
        });
}
handleMawbWithTC(){
      const selectedIds = this.shipments.map(row => row.id);

    if (!this.mawb) {
    this.showToast('Error', 'MAWB is missing', 'error');
        return;
    }

    fetchDocumentsWIthTc({ mawb: this.mawb })
        .then(docIds => {

            if (!docIds.length) {
                this.showToast('Error', 'No documents found. Please Send first.', 'error');
                return;
            }

            
            docIds.forEach(docId => {
                window.open(`/sfc/servlet.shepherd/document/download/${docId}`, '_blank');
            });

        })
        .catch(error => {
            console.error(error);
        });
}

    handleDownloadExcel() {

        const selectedIds = this.shipments
            .filter(row => row.selected)
            .map(row => row.id);

        if (!selectedIds.length) {
            alert('Please select at least one shipment');
            return;
        }

        generateShipmentCSV({ shipmentIds: selectedIds })
            .then(csv => {
                this.downloadCSV(csv);
            })
            .catch(error => {
                console.error('CSV Error', error);
                console.error('CSV Error FULL:', JSON.stringify(error));
                 console.error('CSV Error MESSAGE:', error?.body?.message);
            });
    }
    downloadCSV(csv) {

        const today = new Date().toISOString().slice(0,10);
        const fileName = `${this.selectedPartner}_${this.mawb}_${today}.csv`;
 
        const csvData = "data:text/csv;charset=utf-8,\uFEFF" + encodeURIComponent(csv);

        const link = document.createElement('a');
        link.href = csvData;
        link.download = fileName;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
}
handleExcel() {

    generateExcel({ shipmentIds: this.shipments.map(r => r.id) })
    .then(base64 => {

        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);

        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }

        const blob = new Blob(
            [new Uint8Array(byteNumbers)],
            { type: 'application/octet-stream' } 
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;

        const today = new Date().toISOString().slice(0,10);
        link.download = `${this.selectedPartner}_${this.mawb}_${today}.xls`;

        document.body.appendChild(link);
        link.click();

        document.body.removeChild(link);
        URL.revokeObjectURL(url);

    })
    .catch(error => {
        console.error('Download Error:', error);
    });
}


    handleCustomCompletion(event) {
     
          
       const selectedIds = this.shipments.map(row => row.id);

        if (!selectedIds.length) {
            this.showToast('Error', 'No shipments available', 'error');
            return;
        }

        const shipData = this.shipments.map(row => ({
            shipmentId: row.id,
            weight: row.weight
        }));

        console.log('@@shipmentData:', JSON.stringify(shipData));
        
        console.log('spinner on'+this.isLoading);

        CustomCompletion({shipmentData: JSON.stringify(shipData) })
            .then(() => {
                this.showToast('Success', 'Custom Completion updated successfully', 'success');
                 this.handleStatusUpdate(selectedIds, 'custom completion');
                //  this.clearSelection();
            })
            .catch(error => {
                console.error(error);
            });
            
       this.selectedRows = [];
       this.currentStatus = 'Custom Completion';
       this.updatePath();
    }

    //  Select All Checkbox
    handleSelectAll(event) {
       

    const isChecked = event.target.checked;

    this.shipments = this.shipments.map(row => {
        return {
            ...row,
            selected: isChecked
        };
    });

    this.selectedRows = this.shipments.filter(row => row.selected);

    this.calculateTotals();
}
    

   
    handleRemove(event) {
        /*
        const index = event.target.dataset.index;
        this.shipments.splice(index, 1);  
        this.shipments = [...this.shipments];
        this.calculateTotals();
        */

         const selectedIds = this.shipments
        .filter(row => row.selected)
        .map(row => row.id);

        if (!selectedIds.length) {
            this.showToast('Error', 'Select at least one shipment', 'error');
            return;
        }

        this.isLoading = true;

        removeHawbBulk({ shipmentIds: selectedIds })
            .then(() => {
 
                this.shipments = this.shipments.filter(row => !row.selected);

                this.calculateTotals();

                this.showToast('Success', 'Selected shipments removed', 'success');

            })
            .catch(error => {
                console.error(error);
                this.showToast('Error', 'Failed to remove shipments', 'error');
            })
            .finally(() => {
                this.isLoading = false;
            });
}

savePdfToRecords() {
    savePdf({ 
        masterId: this.masterId
        
    })
    .then(() => {
        console.log('PDF attached successfully');
    })
    .catch(error => {
        console.error(error);
    });
}

handleStatusUpdate(updatedIds, newStatus) {

    this.shipments = this.shipments.map(row => {
        if (updatedIds.includes(row.id)) {
            return {
                ...row,
                status: newStatus   
            };
        }
        return row;
    });
}
clearSelection() {

    this.shipments = this.shipments.map(row => {
        return {
            ...row,
            selected: false
        };
    });

    this.selectedRows = [];
    this.calculateTotals();
}

handleOtherInfoChange(event){
  this.otherInfo = event.detail.value;
}
handlehandlingInfoChange(event){
  this.handlingInfo = event.detail.value;
}
handleAccountInfoChange(event){
  this.AccountInfo = event.detail.value;
}
handleHScodeChange(event){
  this.Hscode = event.detail.value;
}
handleRemarkChange(event){
  this.remark = event.detail.value;
}

handleProductDescChange(event){
  this.productDescripton = event.detail.value;
}
handlefreightType(event){
    this.FreightType = event.detail.value;
}

resetState() {
    this.mawb = '';
    this.selectedPartner = null;
    this.selectedPort = null;

    this.showMawbDetails = false;
    this.mawbData = null;

    this.shipments = [];
    this.selectedRows = [];

    this.totalWeight = 0;
    this.totalPkgs = 0;
    this.totalValue = 0;
    this.selectedCount = 0;

    this.productDescripton = '';
    this.handlingInfo = '';
    this.remark = '';
    this.otherInfo = '';
    this.AccountInfo = '';
    this.Hscode = '';

    this.currentStatus = 'Draft';
    this.updatePath();

    console.log('State reset on tab focus');
}

handleHawbAdd() {

    this[NavigationMixin.Navigate]({
        type: 'standard__navItemPage',
        attributes: {
            apiName: 'HAWB'  
        }
    });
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
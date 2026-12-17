import { LightningElement,track,api } from 'lwc';
import { getBarcodeScanner } from 'lightning/mobileCapabilities'; 
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import checkBagAvailaability from "@salesforce/apex/BikeInventoryAssociationHelper.checkBagAvailaability"; 
import saveBikeInvAssociation from "@salesforce/apex/BikeInventoryAssociationHelper.saveBikeInvAssociation";
import checkforDelink from "@salesforce/apex/BikeInventoryAssociationHelper.checkforDelink";
import getAllRecords from "@salesforce/apex/BikeInventoryAssociationHelper.getAllRecords"; 
import Delink from "@salesforce/apex/BikeInventoryAssociationHelper.Delink"; 

import { NavigationMixin } from 'lightning/navigation'; 

export default class BikeInventoryAssociation extends NavigationMixin(LightningElement) {
@track userId;
@track bagVal;
@track bagGPS;
@track bagLock;
@track showErrorMEssage=false;
@track errorMessage;
@track barcodeScanner;
@track scanningOptions;

@track buttonName ='Reload';
@track showVal = true;
@track showLock = false;
@track showGPS=false;

@track bikeInvAssoWindow=true;
@track allRecords;
@track delinkWindow=false;
@track delikVault;
@track delinkLock;

// ------------ //
 @track showMainWindow=true;
 @track addPackagesWindhow=false;
 @track buttonLabel='Link Vault';
 showLinksWondowEvent(event)
 {
    const label = event.target.label;
    console.log('34 label :'+label);
    this.addPackagesWindhow=true;
   // this.showMainWindow=false;

    console.log('38 label:'+label);
    if(label=='Link Vault')
    {
        this.scanCode('Vault');
    }
    if(label=='Link Lock')
    {
        this.scanCode('Lock');
    }    
     if(label=='DeLink Vault' || label=='Delink Lock')
    {
        this.scanCode(label);        
    }   
    

 }


// ------------- //
buttonEvent(event)
{
    this.reloadAll();
}

saveBags()
{
   // alert('Saving Starts'+JSON.stringify(this.bagVal)+' '+JSON.stringify(this.bagGPS)+' '+JSON.stringify(this.bagLock));
    saveBikeInvAssociation({
        ValtRec : this.bagVal,
        bagLock : this.bagLock
    }).then(result=>{        
        let bikeRecord;
        let resMessage;
        let spRecord = Object.entries(result).map(([key, value]) => {
        bikeRecord = value;
        resMessage = key;
        return { key: key, ...value  };
        });
        if(resMessage=='success')
        {
            /*
            this[NavigationMixin.Navigate]({
                type: 'standard__recordPage',
                attributes: {
                    objectApiName: 'Bike_Inventory_Association__c',
                    recordId: bikeRecord.Id, 
                    actionName: 'view'
                },
            }); 
            */
            this.reloadAll();
            this.bikeInvAssoWindow=true;
            this.showlock=false;
            this.showMainWindow=true;
        }
        else
        {
            this.reloadAll();
        }

    }).catch(error=>{
        alert('Saving Error :'+error);
    });
    
}

reloadAll()
{
    this.getAllBIRecords();
    this.bikeInvAssoWindow=true;
    this.bagVal=null;    
    this.showErrorMEssage=false;
    this.buttonName ='Reload';
    this.showMainWindow=true;
    this.addPackagesWindhow=false;
    this.showDelinkLock=false;
    this.delikVault=null;
    this.delinkLock=null;
    this.showErrorMEssage = false;
    this.errorMessage='';
    
}
delinkEvent()
{

}
 connectedCallback() {
    console.log('inside connectedcallback');
    // this.showMainWindow=true;
    this.getAllBIRecords();
    this.beginScanning();
}
getAllBIRecords()
{
    getAllRecords().then(res=>{
        console.log('112 Result :'+JSON.stringify(res));
        if(res!=null)
        {
            this.allRecords=res;
        }
        else{
            console.log('118 no records Found');
        }
    }).catch(err=>{
        console.log('Line no 120 Got Error :'+err``);
    });
}
 beginScanning() 
 {       
        this.barcodeScanner = getBarcodeScanner(); 
        this.scanningOptions = {
            barcodeTypes: [ 
                this.barcodeScanner.barcodeTypes.CODE_128,
                this.barcodeScanner.barcodeTypes.CODE_39,
                this.barcodeScanner.barcodeTypes.CODE_93,
                this.barcodeScanner.barcodeTypes.DATA_MATRIX,
                this.barcodeScanner.barcodeTypes.EAN_13,
                this.barcodeScanner.barcodeTypes.EAN_8,
                this.barcodeScanner.barcodeTypes.ITF,
                this.barcodeScanner.barcodeTypes.PDF_417,
                this.barcodeScanner.barcodeTypes.QR,
                this.barcodeScanner.barcodeTypes.UPC_A,
                this.barcodeScanner.barcodeTypes.UPC_E 
            ]
        }   
                     
}


delinkSpList(event)
{
    console.log('167 inside delinkSpList');
    if(this.delinkLock!=null && this.delikVault!=null)
    {
        Delink({
            Vault : this.delikVault,
            Lock : this.delinkLock
        }).then(result=>{
            if(result=='Success')
            {
                this.dispatchEvent( new ShowToastEvent({ title: "success",  message:'Successfully delinked', variant: "success" }) );
                this.delikVault=null;
                tis.delinkLock=null;
                this.showMainWindow=true;
                this.bikeInvAssoWindow=true;
                this.getAllBIRecords();
            }
            else
            {
                this.dispatchEvent( new ShowToastEvent({ title: "error",  message:result, variant: "error" }) );
            }
        }).catch(error=>{

        });
    }
}

 scanCode(typeSp) {    
    console.log('39 typeSp :'+typeSp);
    // alert('typeSp :'+typeSp);
    if (this.barcodeScanner.isAvailable()) {                
        this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => {
            let spBagId = scannedBarcode.value;  
             if(typeSp=='Vault' || typeSp=='Lock')               
             {
                if (spBagId != '' && spBagId!=null) {                        
                    checkBagAvailaability({
                        recType: typeSp,
                        recId : spBagId
                    }).then(res=>{
                        let resultFromApex = JSON.stringify(res);
                        // alert('resultFromApex :'+resultFromApex);
                        let attachedVal;
                        let resMessage;
                        let spRecord = Object.entries(res).map(([key, value]) => {
                        attachedVal = value;
                        resMessage = key;
                        return { key: key, ...value  };
                        });                    
                        if(resMessage=='success')
                        {
                            // alert('225 resMessage :'+resMessage);
                            if(typeSp=='Vault')
                            {
                                this.bagVal = attachedVal;
                                this.showlock=true;
                                this.showMainWindow=false;
                                this.bikeInvAssoWindow=false;
                            }
                            if(typeSp=='Lock')
                            {
                                this.bagLock = attachedVal;  
                                this.showlock=false;                              
                            }                             
                        // console.log('53 Next Process Res:'+JSON.stringify(res));
                            this.showErrorMEssage=false;
                        this.dispatchEvent( new ShowToastEvent({ title: "success",  message: 'Record '+attachedVal.Name+'Created Successfully', variant: "success" }) );
                        // alert('106 Result :'+JSON.stringify(res));
                        if(this.bagVal!=null && this.bagLock!=null)
                        {
                            // this.buttonName='Save';
                                // this.saveBags();
                                // this.buttonLabel='Link Vault';
                        }
                        }
                        else
                        {
                            //alert('251 resMessage :'+resMessage);
                            this.showErrorMEssage=true;
                            this.errorMessage = resMessage;
                            this.showMainWindow=false;
                        }
                    }).catch(error=>{
                        this.showErrorMEssage=true;
                        this.errorMessage = 'Line 120'+JSON.stringify(error);
                    }) ;                  
                }
             }
             else if(typeSp=='DeLink Vault' || typeSp=='Delink Lock')
             {
                if(spBagId!=null)
                {
                    checkforDelink({
                        SpName : spBagId,
                        typeOfSp : typeSp,
                        delikVault : this.delikVault
                    }).then(results=>{
                        let attachedVal;
                        let resMessage;
                        let spRecord = Object.entries(results).map(([key, value]) => {
                        attachedVal = value;
                        resMessage = key;
                        return { key: key, ...value  };
                        }); 
                        if(resMessage=='success')
                        {
                            if(typeSp=='DeLink Vault')
                            {
                                this.delikVault = attachedVal;
                                this.showDelinkLock = true;
                                this.showMainWindow=false;
                                this.bikeInvAssoWindow=false;
                                this.dispatchEvent( new ShowToastEvent({ title: "success",  message: "Vault Scanned Successfully", variant: "success" }) );
                                this.showErrorMEssage=false;
                                this.errorMessage = '';  
                            }
                            if(typeSp=='Delink Lock')
                            {
                                this.delinkLock = attachedVal;
                                this.showDelinkLock = false;
                                this.showErrorMEssage=false;
                                this.errorMessage = ''; 
                            }                        
                        }
                        else
                        {
                            this.showErrorMEssage=true;
                            this.errorMessage = resMessage;  
                            this.dispatchEvent( new ShowToastEvent({ title: "error",  message: resMessage, variant: "error" }) );                          
                        }
                    }).catch(errors=>{
                            this.dispatchEvent( new ShowToastEvent({ title: "error",  message: errors , variant: "error" }) );
                    })
                }
             }
             else {

             }

           // alert('Scanning Completed');
        }).catch((error) => {  
           // alert('118 error :'+JSON.stringify(error));          
            this.dispatchEvent( new ShowToastEvent({ title: "Information",  message: "BarCode Not Compatable.", variant: "information" }) );
            this.barcodeScanner.endCapture();
                
        }).finally(() => { 
            this.barcodeScanner.endCapture();
        });
        
    } 
    else
    {
        alert('Scanner not Available');
    }      
 }

 userChange(event)
 {
    console.log('inside userChange');
    let changedValue = event.target.value;
    console.log('12 changedValue:'+changedValue);
    this.userId = changedValue;
 }
}
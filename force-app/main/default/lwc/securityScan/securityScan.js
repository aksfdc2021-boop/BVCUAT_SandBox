import { LightningElement,track,api } from 'lwc';
import {getBarcodeScanner} from 'lightning/mobileCapabilities';
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import FORM_FACTOR from '@salesforce/client/formFactor';
import getRecord from "@salesforce/apex/SecurityScanHelper.getRecord";
import geCurrenttUserRecord from "@salesforce/apex/SecurityScanHelper.geCurrenttUserRecord";
import getTodayRecords from "@salesforce/apex/SecurityScanHelper.getTodayRecords";

import getTodaySSPRecords from "@salesforce/apex/SecurityScanHelper.getTodaySSPRecords";

import checkRecord from "@salesforce/apex/SecurityScanHelper.checkRecord";
import completeScanAction from "@salesforce/apex/SecurityScanHelper.completeScanAction";

import { getLocationService } from 'lightning/mobileCapabilities';

export default class SecurityScan extends LightningElement 
{
    myLocationService;
    currentLocation;
    locationButtonDisabled = false;
    requestInProgress = false;

    @track showItems=false;
    @track showManual=false;
    @track scannedRecords=[];

    @track scannedPKSRecords=[];
    @track scannedLHSRecords=[];
    @track scannedDSRecords=[];

    @track showRecords=[];
    @track barCodeData;
    deviceType = FORM_FACTOR;
    @track city;
    @track error;
    @track userData;
    @track scannedButton;
    textValue = 'ABC';
    isLoading=false;

    @track showmodal=false;
    @track scannedItems=[];
    @track isMobile=false;
     enteredName='Shipping Note Number (Manual)';
    @track ListofAllRecords=[];
    @track ListofAllRecordsWithNumber=[];

    @track ListofAllsspRecordsWithNumber=[];

    @track isMobile=false;
    @track isBarCodeScan =true;
    @track showMain=true;

    @track selectedMovementTypeValue = 'None';
    isDisabled = true;
    stasrtMenu=true;

    showVehicleNumber=false;
    vehicleNumber='';

    movementOptions = [
        { label: 'None', value: 'None' },
        { label: 'Vehicle In', value: 'Vehicle In' },
        { label: 'Vehicle Out', value: 'Vehicle Out' },
        { label: 'Hub In', value: 'Hub In' },
        { label: 'Hub Out', value: 'Hub Out' },
        { label: 'Vault In', value: 'Vault In' },
        { label: 'Vault Out', value: 'Vault Out' },
        { label: 'Airport In', value: 'Airport In' },
        { label: 'Airport Out', value: 'Airport Out' }
    ];
    moveToNext()
    {
        this.stasrtMenu = this.selectedMovementTypeValue=='None'?true:false; 
    }
      goBack()
    {
        this.stasrtMenu = true; 
        this.vehicleNumber='';
        this.selectedMovementTypeValue='None';
        this.showVehicleNumber=false;
    }  
    handleVehicleNumverChange(event)
    {
       this.vehicleNumber = event.detail.value; 
    }
    handleChange(event) {
        this.selectedMovementTypeValue = event.detail.value;
        this.isDisabled = this.selectedMovementTypeValue=='None'?true:false; 
        let show=false;
        if(this.selectedMovementTypeValue=='Vehicle In' || this.selectedMovementTypeValue=='Vehicle Out')
        {
            show=true;
        }
        this.showVehicleNumber =show; 
    }

     getSpRecords()
     {
        getTodayRecords().then(result=>
        {
            console.log('99 Result :'+JSON.stringify(result));
            if(result)
            {
                this.scannedRecords = result;
                this.ListofAllRecords = result;
                this.ListofAllRecordsWithNumber = result.map((rec, index) => {
                return {
                    number: index + 1,
                    record: rec
                };
            });
            console.log('ListofAllRecordsWithNumber :'+ListofAllRecordsWithNumber);


            }
        }).catch(error=>{
            console.log('47 Result :'+JSON.stringify(error));
        });

        getTodaySSPRecords().then(res=>{
            console.log('119 res :'+JSON.stringify(res));
            if(res!=null)
            {
                this.ListofAllsspRecordsWithNumber = res.map((rec, index) => {
                return {
                    number: index + 1,
                    record: rec
                };
            });
            }
        }).catch(er=>{
            console.log('120 er :'+JSON.stringify(er));
        });
     }
    connectedCallback() 
    {
        console.log('deviceType :'+this.deviceType);
        this.getSpRecords();
        geCurrenttUserRecord().then(res=>{
            console.log('res :'+JSON.stringify(res));
            this.userData = res;
        }).catch(err=>{
            console.log('29 user Error');
        });

        if(this.deviceType!='Large')
        {
            this.showManual=false;
            this.isMobile=true;
        }
        else
        {

        }
    }  
    mobileManualScan(event)
    {
        this.showmodal=true;
        this.showMain=false;
        this.textValue='';
        this.isBarCodeScan=false;
    }
    initBarcodeScanner()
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
            this.barcodeScanner.barcodeTypes.ITF 
        ]
        }

        if (this.barcodeScanner.isAvailable()) {
            
            this.barcodeScanner.beginCapture(this.scanningOptions).then((result) => { 
                this.barCodeData = result.value;
                console.log('32 barCodeData:'+this.barCodeData);
                if(this.barCodeData != '' && this.barCodeData != null) 
                { 
                   this.checkSecurePackaging(this.barCodeData);
                   // this.getSPRecord(this.barCodeData);
                }
            }).catch((error) => {
                this.barcodeScanner.endCapture(); 
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Information",
                        message: "Failed to scan Shipping Note Number, please scan valid one properly.",
                        variant: "warning"
                    })
                );                           
            }).finally(() => { 
                this.barcodeScanner.endCapture(); 
            }); 

        } else {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Scanner not available or turned off.",
                    variant: "information"
                })
            );
        }  
    }
  addSB()
  {
    this.checkSecurePackaging(this.barCodeDatal);
  }  
    handleShippingNoteNumberManualChange(event) {
        this.barCodeDatal = event.target.value;  
        console.log('79 barCodeDatal :'+this.barCodeDatal);
        console.log('80deviceType :'+this.deviceType);
        
    }
    
addAnother(event)
{
   this.initBarcodeScanner(); 
}
clearValues()
{
    this.barCodeDatal=null;
    this.showmodal=false;
    this.scannedItems=[];
    this.showMain = true;
}    
completeAction(event)
{
    if(this.scannedItems.length>0)    
    {
        const namesSPArray = Array.from(this.scannedItems.values()).map(item => item.name);
        console.log('205 scannedItems :'+JSON.stringify(this.scannedItems));
        console.log('205 namesSPArray :'+namesSPArray);
        completeScanAction({ 
            selectedMovementTypeValue : this.selectedMovementTypeValue,
            vehicleNumber:this.vehicleNumber,
            scannedItems : JSON.stringify(this.scannedItems)
        }).then(res=>{
            console.log('209 res :'+JSON.stringify(res));
            this.showToast('success','Scanned Successfully','success');
           // this.ListofAllRecords = res.spRecordiLst;
           this.getSpRecords();
            console.log('209 ListofAllRecords :'+JSON.stringify(this.ListofAllRecords));
        }).catch(error=>{

        });
        this.showMain = true;        
    }
    else
    {
        this.showToast('Information','Scan Items Before Complete','warning');
    }

    this.clearValues();
}
closeAction(event)
{
    
    this.clearValues();
}
    checkSecurePackaging(name)
    {
        let temp=[];
        console.log('217 checkSecurePackaging : '+name);
        console.log('217 checkSecurePackaging length : '+name.length);
        let valid=false;
        if (name!=null && name!='') 
        {
            valid=true;
        }     
        if(valid)
        {
            console.log('218 his.scannedItems.length :'+this.scannedItems.length);
            checkRecord({
                spName : name
            }).then(result=>{
                console.log('217 result'+JSON.stringify(result));
                if(result=='success')
                {
                    const found = this.scannedItems.find(item => item.name === name);
                    if(!found)
                    {
                        console.log('225 scannedItems :'+JSON.stringify(this.scannedItems));
                        const newId = parseInt(this.scannedItems.length)+1;
                        const newItem = {
                            id: newId,
                            name: name
                        };
                        this.scannedItems = [...this.scannedItems, newItem];
                        console.log('229 scannedItems :'+JSON.stringify(this.scannedItems));
                    }
                    else
                    {
                        this.showToast('Information','Already Scanned.','warning'); 
                    }
                    console.log('233 Item Added:', newItem);
                }
                else
                {
                    this.showToast('Information','Failed to scan Shipping Note Number, please scan valid one properly.','warning');
                }
                
            }).catch(err=>{
            });
        }

    }

    handleRemove(event)
    {
        const recordId = event.target.dataset.id;

        this.scannedRecords = this.scannedRecords.filter(
            rec => rec.Id !== recordId
        );

        console.log('Remaining Records:', JSON.stringify(this.scannedRecords));
    }
    getSPRecord(spName)
    {
        console.log('196 inside getSPRecord');
        console.log('196 inside spName :'+spName);
        console.log('196 inside this.scannedButton :'+this.scannedButton);
        this.isLoading = true;
        // scannedRecords
       // console.log('201 this.scannedRecords :'+JSON.stringify(this.scannedRecords));
        const existingRecord = this.scannedRecords.find(r => r.Name === spName);
        console.log('202 existingRecord:'+JSON.stringify(existingRecord));
        if(existingRecord)
        {
            let ListName=null;    
            console.log('220 inside ListName :'+ListName);  
            if(ListName==null || existingRecord.Type_of_Packaging__c=='Wire Seal')                  
            {
                this.ScanSPRecord(spName);
            }
            else
            {
                this.showToast('Error','Record Existed from '+ListName,'error'); 
                this.isLoading = false;
            }          
        }
        else
        {
            this.ScanSPRecord(spName);
        }
    }
ScanSPRecord(spName)
{
    console.log('240 spName :'+spName);
    getRecord({
        Name : spName,
        ButtonName : this.scannedButton
    }).then(res=>{
        console.log('91 inside res :'+JSON.stringify(res));

        if(res.message=='Success')
        {
            let recored = res.spRecord;
        // let recored = res;
            let tempRecords=[];
            console.log(' 102 recored :'+recored.Name);
            this.showToast('success','Scanned Successfully','success'); 
            this.getSpRecords();
            this.isLoading = false;
            window.location.reload();
        }
        else
        {
            this.showToast('Error',res.message,'error');
            this.isLoading = false;
        }            
        console.log('110  this.scannedRecords :'+JSON.stringify(this.scannedRecords));
    }).catch(error=>{
        console.log('⚠️ No Record Found');
        this.showToast('Error','No Record Found','error');
        this.isLoading = false;
    });
}

    buttonClick(event)
    {
        this.showMain=false;
        this.textValue=null;
        this.isBarCodeScan=true;
        const clickedLabel = event.target.label;  // 👈 get button label
        console.log('Clicked Button Label: ', clickedLabel);
        this.scannedButton = clickedLabel;
        this.showmodal=true;
        this.showManual=this.deviceType=='Large'?true:false;
        this.isMobile = !(this.showManual);
        if(!this.showManual)
        {
            this.initBarcodeScanner();
        }             
    }

    showToast(vari,msg,title)
    {
        this.dispatchEvent(
            new ShowToastEvent({
            title: title,
            message: msg,
            variant: vari
            })
        );
    }
}
/**
 * @description       : 
 * @author            : ChangeMeIn@UserSettingsUnder.SFDoc
 * @group             : 
 * @last modified on  : 02-10-2022
 * @last modified by  : ChangeMeIn@UserSettingsUnder.SFDoc
 * Modifications Log 
 * Ver   Date         Author                               Modification
 * 1.0   07-14-2021   ChangeMeIn@UserSettingsUnder.SFDoc   Initial Version 
 * 1.1   24-0402026   imran.shaik@bvclogistics.com    
 *          based on eSHIP assigning Consinee Name mapping and showing Destination Address lines 102, 477,478
**/
import { LightningElement,wire,track } from 'lwc';
import { getBarcodeScanner } from 'lightning/mobileCapabilities';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';  
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c'; 
import { NavigationMixin } from 'lightning/navigation';
import PROFILE_NAME from '@salesforce/schema/User.Profile.Name';
import USER_ID from '@salesforce/user/Id';
import {getRecord} from 'lightning/uiRecordApi'; //Operations Field Executive
import EXECUTIVE_PROFILE_NAME from '@salesforce/label/c.ExecutiveProfileName';

// Get Secure bag and Seal Id.
import bagBySealId from "@salesforce/apex/TM_ShipmentTrackerController.bagBySealId";
import bagBySecureBagId from "@salesforce/apex/TM_ShipmentTrackerController.bagBySecureBagId";
import scanningInProgress from "@salesforce/apex/TM_ShipmentTrackerController.scanningInProgress";
import updateSecureBag from "@salesforce/apex/TM_ShipmentTrackerController.updateSecureBag";
import updateNormalBag from "@salesforce/apex/TM_ShipmentTrackerController.updateNormalBag";
import LoggedInUserHub from "@salesforce/apex/TM_ShipmentTrackerController.LoggedInUserHub";
import upadateScanBagsWithNoseal from "@salesforce/apex/TM_ShipmentTrackerController.upadateScanBagsWithNoseal";
import completeAwbProcess from "@salesforce/apex/TM_ShipmentTrackerController.completeAwbProcess";
import fetchTrunksByAwb from "@salesforce/apex/TM_ShipmentTrackerController.fetchTrunksByAwb";
import getLoggedInUserHub from '@salesforce/apex/TM_ShipmentTrackerController.getLoggedInUserHub';


const bagSet = new Set(); 

const columns = [
    
    { label: 'Secure Bag', fieldName: 'Name' }
    
];

/*const columns = [
    { label: 'Shipping Note Number', fieldName: 'Shipping_Note_Number__c' },
    { label: 'Secure Bag', fieldName: 'Secure_Bag__r.Name' },
    { label: 'Cargo Type', fieldName: 'Cargo_Type__c' },
    { label: 'Destination Hub', fieldName: 'Destination_Hub__c' }
];*/


export default class TmsShipmentTracker extends NavigationMixin(LightningElement) {
    
    @track barcodeScanner; 
    @track scanningOptions; 
    @track currentSecureBags;  
    @track isLocation = false;
    @track ishub = false;
    @track isAirport = false; 
    @track isVehicle = false;
    @track isExhibition = false;
    @track isLoading  = false;  
    @track updateSucessBag = [];
    @track updateMisroutedBag = []; 
    @track bagInformation ='';
    @track sealID = '';
    @track sealManualId = ''; 
    @track secureBagID = '';
    @track secureBagManualId = ''; 
    @track isSealIdManual = false;
    @track mainView = true;
    @track sealView = false;
    @track bagView = false;
    @track erorrmessage = 'Unknown erorr';
    @track bagCount = 0;
    @track exitButton = true;
    @track isCountMismatch = false;
    @track normalBagButton = false;
    @track bagLockStatus = '';
    @track isHubUser = false;
    @track options = [];
    @track isSealButtonDisable = false;
    @track isVaultId;
    @track isVehicleId;
    @track scanbag = true;
    @track columns = columns;
    @track bagArray =[];
    @track sealArray =[];
    @track totalBagLength;
    @track value = '';
    @track selectedBags;
    @track checkedBags = [];
    @track unique=[];
    @track consigneeName = '';
    @track UnseletedCheckIds = [];
    @track selectedBagRecord = '';
    @track selectedBagRecord1 = '';
    @track defaultAllBagRecords = [];
    @track tmpUnselectedSecureBagIds = [];
    @track tempArray = [];
    @track enableUnlockSealCompleteButton = true;
    @track disabledPartialScanBagUnderSeal = false;
     @track showeShip=false;  
    //@track nextDestination;
    @track packagingType;
    @track trunkId;

    @track enableScanBagForUnlockSealCompleteButton = true;    
    value = 'Hub';
    @track SPSealId; // added by Imran on Dec 27
    @track show_SB_Button=false;

    //awb scanning varibales

    @track isAwbSection = false;
    @track selectedPort;
    @track selectedAirport;
    @track awbNumber = '';
    @track awbPrefix = '';
    @track trunkList = [];
    @track selectedTrunks = [];
    @track trunkRemarks = {};
    @track showTrunkSection = false;
    @track showAwbTable = false;
    @track showAwbSearchButton = false;
    @track deselectedTrunks = [];
    @track showAirlineModal = false;
    @track userHubName = '';

    @wire(getRecord, {
        recordId: USER_ID,
        fields: [PROFILE_NAME]
    }) wireuser({
        error,
        data
    }) {
        if (error) {
           this.error = error ;  
        } else if (data) { 
            let profileName = data.fields.Profile.value.fields.Name.value; 
            if(profileName === EXECUTIVE_PROFILE_NAME){
                this.options = [
                    { label: '-- Select --', value: '' },
                    { label: 'Port', value: 'Port' } 
                ];
            }  else{
                this.options =  [
                    //{ label: '-- Select --', value: '' },
                    { label: 'Hub', value: 'Hub', defaultChecked: true },
                    { label: 'Port', value: 'Port' },
                    { label: 'Vehicle', value: 'Vehicle'},
                    { label: 'Vault', value: 'Vault'},
                    { label: 'Exhibition', value: 'Exhibition'}  
                ];
            }        
        }
    } 

    connectedCallback() {

        this.isLoading = true;
        this.beginScanning(); 
         
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => { 
                SHIPMENT_TRACKING.Geocode__Latitude__s = position.coords.latitude;
                SHIPMENT_TRACKING.Geocode__Longitude__s = position.coords.longitude; 
            });
        } 

        //this.buttonComete = true; 
        LoggedInUserHub().then(result=>{
            this.hubName = result.HubName;
            console.log('Current LoggedIn User Hub '+this.hubName);
            if(result == null){
                this.isHubUser = true;
                this.mainView = false;
                this.sealView = false;
                this.bagView = false;
                this.isCountMismatch = false;
            } 
        }).catch(error=>{
            if (error) {  
                this.isHubUser = true;
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "WARNING ",
                        message: "You don't have the level of access required to complete this action. Please contact your administrator for help.",
                        variant: "warning"
                    })
                );
            } 
        }).finally(()=> {
            this.isLoading = false;
        });


          getLoggedInUserHub()
            .then(result => {
                this.userHubName = result;
            })
            .catch(error => {
                console.error(error);
            });
        
    }

    /* checkAll() {
        var checkboxes = document.getElementsByName('selectedRecord');
        var checkAllCheckbox = document.getElementById('checkAll');
        for (var i = 0; i < checkboxes.length; i++) {
            checkboxes[i].checked = checkAllCheckbox.checked;
        }
    } */

    selectedCheckboxes(event){
        var checkValue = event.target.checked;
        //console.log('Check box value ',checkValue);
        //console.log('Check box value defaultAllBagRecords ',this.defaultAllBagRecords);
        
        if(checkValue === true){
            this.selectedBagRecord = event.target.value;
            //console.log('Selected Ids ',this.selectedBagRecord);
           
    
        }else {
            this.UnseletedCheckIds.push(event.target.value);
            
            this.tempArray.push(this.defaultAllBagRecords.filter(value => value.Secure_Bag__r.Id === event.target.value));
            //console.log('checking unselected bags ',this.tempArray);    
        
        }

           
       
    }

    fetchSealBagByID(barcodeValue){
        this.isLoading = true;
        this.mainView = false;
        this.bagView = false;
        this.isHubUser = false;
        console.log('208 barcodeValue :'+barcodeValue);
        bagBySealId({
            bagId : barcodeValue
        }).then(data=>{ 
            this.sealManualId = '';
            this.bagInformation = JSON.parse(JSON.stringify(data));
            console.log('213 : this.bagInformation :'+this.bagInformation);
            this.sealArray.push(this.bagInformation);
            //this.totalBagLength = this.sealArray.length;
            
            //alert('this.bagInformation '+JSON.stringify(this.bagInformation));

            console.log('Scan Seal Record ',this.sealArray);
            if(this.bagInformation){
                if(this.bagInformation.typeOfBag ==="Seal-Bag"){
                    this.sealView = true;
                    this.bagCount = this.bagInformation.numberOfBag; 
                    this.nextDestination = this.bagInformation.nextDestination;
                    this.packagingType = this.bagInformation.packagingType;
                    this.trunkId = this.bagInformation.trunkId;

                    console.log('Seal Destination '+this.nextDestination);
                    console.log('User Hub '+this.hubName);

                    if(this.nextDestination != this.hubName){
                        this.enableUnlockSealCompleteButton = false;
                    }
                    

                }else{
                    this.sealView = false;
                    this.isSealIdManual = true; 
                } 

                scanningInProgress({
                    bagData : this.bagInformation
                }).then(data=>{
                    if(data){ 
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Success",
                                message: "Scanning completed.",
                                variant: "success"
                            })
                        );
                    } 
                }).catch(error =>{
                    if (error) { 
                        if (Array.isArray(error.body)) {
                            this.erorrmessage = error.body.map(e => e.message).join(', ');
                        } else if (typeof error.body.message === 'string') {
                            this.erorrmessage = error.body.message;
                        } 
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Information",
                                message: this.erorrmessage,
                                variant: "Information"
                            })
                        );                        
                    }
                    this.mainView = true;
                    this.sealView = false;
                    this.bagView = false;
                    this.isSealIdManual = false; 
                    this.bagInformation = '';
                    this.bagCount = '';
                    
                }).finally(()=>{
                    
                    this.isLoading = false;
                    console.log('Spinner stop or not ',this.isLoading);
                });  
            }


        }).catch(error =>{
            if (error) { 
                if (Array.isArray(error.body)) {
                    this.erorrmessage = error.body.map(e => e.message).join(', ');
                } else if (typeof error.body.message === 'string') {
                    this.erorrmessage = error.body.message;
                } 
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Information",
                        message: "You have entered invalid Seal Id",
                        variant: "Information"
                    })
                ); 
            }
            this.mainView = true;
            this.sealView = false;
            this.bagView = false;
            this.isSealIdManual = false;
            this.bagCount = '';
            
            this.bagInformation = '';
        }).finally(()=>{
            this.isLoading = false;
        });
    }
 
    fetchSecureBagByID(barcodeValue, bagData, bagType){ 
        this.isLoading = true;
        let bagmap = new Map(Object.entries(bagData)); 
        console.log('bagmap to check ',bagmap.values());
        if(bagmap.has(barcodeValue)){
            this.currentSecureBags = bagmap.get(barcodeValue);

            // Check if Consignee_Name_TMS__r data is not available
            if (this.currentSecureBags.Shipment__r && this.currentSecureBags.Shipment__r.Consignee_Name_TMS__r) {
                this.currentSecureBags.consigneeName = this.currentSecureBags.Shipment__r.Consignee_Name_TMS__r.Name;
            } else {
                this.currentSecureBags.consigneeName = "";
            }

            console.log('Data in currentSecureBags : ',this.currentSecureBags);
            if(this.bagArray.length > 0){
                const tmpArray = this.bagArray.filter(value => value.Secure_Bag__r.Id === this.currentSecureBags.Secure_Bag__r.Id);
                if(tmpArray.length > 0){
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Alert: ",
                            message: "Secure Bag is already exist",
                            variant: "warning"
                        })
                    );
                    //alert("Secure Bag is already exist");
                } else {
                    //this.bagArray.push(this.currentSecureBags);
                    this.bagArray.unshift(this.currentSecureBags);
                    for(let i=0;i<this.bagArray.length;i++){
                        this.bagArray[i].checkId = "true";
                    }
                    this.checkedBags.push(this.currentSecureBags.Secure_Bag__r.Id);
                    /*this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: " Scanning complete.",
                            variant: "success"
                        })
                    );*/ 
                    
                }
            } else {
                //this.bagArray.push(this.currentSecureBags);
                this.bagArray.unshift(this.currentSecureBags);

                for(let i=0;i<this.bagArray.length;i++){
                    this.bagArray[i].checkId = "true";
                }
                console.log('0casdadasdasd ',JSON.stringify(this.bagArray));
                console.log('this.bagArray.size() '+this.bagArray.length);
                this.checkedBags.push(this.currentSecureBags.Secure_Bag__r.Id);
                console.log('this.checkedBags.length '+this.checkedBags.length);
                
                /*this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Success",
                        message: " Scanning complete.",
                        variant: "success"
                    })
                ); */
            }
            
            this.totalBagLength = this.bagArray.length;
            

            //this.bagArray.push(bagmap.get(barcodeValue));
            this.updateSucessBag.push(bagmap.get(barcodeValue));
            //this.defaultAllBagRecords = this.updateSucessBag;
            console.log('for checking updateSucessBag ',this.updateSucessBag);
            console.log('for checking updateSucessBag.size() ',this.updateSucessBag.length);
            
            //console.log('this.bagCount in fetchSecureBagByID '+this.bagCount);
            if(this.bagCount == 0 || this.bagCount <0){
                this.bagCount = 0;
            }else{
                if(! bagSet.has(barcodeValue)){
                    this.bagCount--;
                }
            }

            bagSet.add(barcodeValue);
        
            this.isLoading = false;

            // if(this.bagCount == 0)
            if(this.totalBagLength == 1)
            {
                this.enableScanBagForUnlockSealCompleteButton = false;
            }
            console.log('this.bagCount in fetchSecureBagByID '+this.bagCount);



            
        }else{ 
            console.log('for checking SHIPMENT_TRACKING : ',SHIPMENT_TRACKING);
         bagBySecureBagId({
                bagId : barcodeValue,
                trackingrecord : SHIPMENT_TRACKING,
                bagMode : bagType
            }).then(data=>{
                console.log('414 data :'+JSON.stringify(data));
                let result;
                if(data.haveError==true)
                {
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Alert: ",
                                message: data.errorMessage,
                                variant: "error"
                            })
                        );
                }
                else
                {
                    if(data.shipmentRecordMap){ 
                        result = new Map(Object.entries(data.shipmentRecordMap));
                    }                 
                    
                    this.currentSecureBags = result.get(barcodeValue);             
                    console.log('eeee for checking ',JSON.stringify(result.get(barcodeValue)));
                    
                  //added by govind for exhibition

                  if(this.currentSecureBags.is_Exhibition__c == false && this.isExhibition == false){
                      console.log('enetred in is exhibtion and exhibition false ');                 
                    // Check if Consignee_Name_TMS__r data is not available
                    if (this.currentSecureBags.Shipment__r && this.currentSecureBags.Shipment__r.Consignee_Name_TMS__r) {
                        this.currentSecureBags.consigneeName = this.currentSecureBags.Shipment__r.Consignee_Name_TMS__r.Name;
                    } else {
                        // 1.1 
                        this.showeShip = this.currentSecureBags.Shipment__r.Product_Code__c=='eSHIP'?true:false;
                        this.currentSecureBags.consigneeName = this.currentSecureBags.Shipment__r.Product_Code__c=='eSHIP'?this.currentSecureBags.Shipment__r.Consignee_Address_Eship__c:'';
                    }
                    
                    if(this.bagArray.length > 0){
                        const tmpArray = this.bagArray.filter(value => value.Secure_Bag__r.Id === this.currentSecureBags.Secure_Bag__r.Id);
                        if(tmpArray.length > 0){
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Alert: ",
                                    message: "Secure Bag is already exist",
                                    variant: "warning"
                                })
                            );
                            //alert("Secure Bag is already exist");
                        } else {


                            if(bagType == 'Misrouted'){

                                this.dispatchEvent(
                                    new ShowToastEvent({
                                        title: "Alert",
                                        message: "This Bag is not associated with this seal.",
                                        variant: "warning"
                                    })
                                );
                                /* this.exitButton = false;
                                this.isSecureIdManual = true;
                                this.bagView = true;
                                this.sealView = false; 
                                this.mainView = false;
                                this.sealManualId = false; */ 
                            }else{
        
                                //this.bagArray.push(this.currentSecureBags);
                                
                                if(this.currentSecureBags.Seal_Id__c != null && this.currentSecureBags.Seal_Id__c != undefined &&  this.currentSecureBags.Seal_Id__c != '' ){
                                    
                                    var leftSealIdNames = this.currentSecureBags.Secure_Bag__r.Name;
                                    var leftsealIDValue = this.currentSecureBags.Seal_Id__r.Name;

                                    console.log('leftSealIdNames : '+leftSealIdNames);
                                    console.log('leftsealIDValue : '+leftsealIDValue);
                                

                                    this.dispatchEvent(
                                        new ShowToastEvent({
                                            title: "Error",
                                            message: 'Please unlock the seal for secure bags: ' +' '+ leftSealIdNames + ' ' + ' SealId: ' +' '+ leftsealIDValue ,
                                            //message: 'Please unlock the seal for secure bags',
                                            variant: "error"
                                        })
                                    );
                                    //alert("Secure Bag is already exist");
                                } else {

                                    this.bagArray.unshift(this.currentSecureBags);
                                    for(let i=0;i<this.bagArray.length;i++){
                                        this.bagArray[i].checkId = "true";
                                        console.log('422 this.bagArray[i].: '+this.bagArray[i].Secure_Bag__r.Name);
                                    }

                                    
                                    console.log('for checking bag array after 17. ',this.bagArray);
                                }
                            /*    
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Success",
                                    message: " Scanning complete.....",
                                    variant: "success"
                                })
                            );*/
                            
                            }





                            /*this.bagArray.push(this.currentSecureBags);

                            for(let i=0;i<this.bagArray.length;i++){
                                this.bagArray[i].checkId = "true";
                            }
                            
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Success",
                                    message: " Scanning complete.",
                                    variant: "success"
                                })
                            ); */
                        
                        }
                    } else {

                        if(bagType == 'Misrouted'){
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Alert",
                                    message: "This Bag is not associated with this seal.",
                                    variant: "warning"
                                })
                            );
                        /*  this.exitButton = false;
                            this.isSecureIdManual = true;
                            this.bagView = true;
                            this.sealView = false; 
                            this.mainView = false;
                            this.sealManualId = false;  */
                        }else{

                            //this.bagArray.push(this.currentSecureBags);
                            console.log('this.currentSecureBags.Seal_Id__c :',this.currentSecureBags.Seal_Id__c);
                            

                            if(this.currentSecureBags.Seal_Id__c != null && this.currentSecureBags.Seal_Id__c != undefined &&  this.currentSecureBags.Seal_Id__c != '' ){
                                var leftSealID1Names = this.currentSecureBags.Secure_Bag__r.Name;
                                var leftsealID1Value = this.currentSecureBags.Seal_Id__r.Name;

                                console.log('leftSealID1Names : '+leftSealID1Names);
                                console.log('leftsealID1Value : '+leftsealID1Value);
                                    this.dispatchEvent(
                                        new ShowToastEvent({
                                            title: "Error",
                                            message: 'Please unlock the seal for secure bags:  ' + leftSealID1Names +'  SealID:  ' + leftsealID1Value ,
                                            variant: "error"
                                        })
                                    );
                                    //alert("Secure Bag is already exist");
                            }else {

                            
                                this.bagArray.unshift(this.currentSecureBags);
                                for(let i=0;i<this.bagArray.length;i++){
                                    this.bagArray[i].checkId = "true";
                                }
                                
                                console.log('for checking bag array after 17. ',this.bagArray);
                            }
                            
                        
                        }

                        /*this.bagArray.push(this.currentSecureBags);

                        for(let i=0;i<this.bagArray.length;i++){
                            this.bagArray[i].checkId = "true";
                        }
                    console.log('0casdadasdasd ',JSON.stringify(this.bagArray));
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Success",
                                message: " Scanning completeddd.",
                                variant: "success"
                            })
                        ); */
                        this.isLoading = false;
                    }
                    
                    this.totalBagLength = this.bagArray.length;
                    console.log('currentSecureBags Data ',JSON.stringify(this.currentSecureBags));
                    console.log('result.get(barcodeValue).Seal_Id__c ',result.get(barcodeValue).Seal_Id__c);
                    if(result.get(barcodeValue).Seal_Id__c != undefined && result.get(barcodeValue).Seal_Id__c != null && result.get(barcodeValue).Seal_Id__c !=''){
                        console.log('Inside If to check');
                        
                        
                        
                    } else {
                        console.log('Inside else to check');
                        this.updateMisroutedBag.push(result.get(barcodeValue));
                        
                    }
                    
                    //this.updateSucessBag.push(result.get(barcodeValue));
                    console.log('for checking SHIPMENT_TRACKING befor upadateScanBagsWithNoseal ',SHIPMENT_TRACKING);
                    if(bagType == 'Misrouted'){
                    upadateScanBagsWithNoseal({     
                        trackingRecord : SHIPMENT_TRACKING,          
                        secureBagList : this.updateMisroutedBag
                    });
                    }


                    console.log('updateMisroutedBag kjhkjhkjhskdfjhkjdhf ',this.updateMisroutedBag);
                    this.defaultAllBagRecords = this.updateMisroutedBag;
                    //console.log('Data selected for scanning complete ',this.defaultAllBagRecords);

                    //this.updateMisroutedBag.push(this.currentSecureBags); 
                    

                    /*if(bagType == 'Misrouted'){
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Alert",
                                message: " : Missrouted Bag.",
                                variant: "warning"
                            })
                        );
                    }*/
                    /*
                    this.exitButton = false;
                    this.isSecureIdManual = true;
                    this.bagView = true;
                    this.sealView = false; 
                    this.mainView = false;
                    this.sealManualId = false; */
                    //enableScanBagForUnlockSealCompleteButton = false;
                }else if(this.currentSecureBags.is_Exhibition__c == true && this.isExhibition == true){

                     console.log('enetred in is exhibtion and exhibition true ');


                    // Check if Consignee_Name_TMS__r data is not available
                    if (this.currentSecureBags.Shipment__r && this.currentSecureBags.Shipment__r.Consignee_Name_TMS__r) {
                        this.currentSecureBags.consigneeName = this.currentSecureBags.Shipment__r.Consignee_Name_TMS__r.Name;
                    } else {
                        this.currentSecureBags.consigneeName = "";
                    }
                    
                    if(this.bagArray.length > 0){
                        const tmpArray = this.bagArray.filter(value => value.Secure_Bag__r.Id === this.currentSecureBags.Secure_Bag__r.Id);
                        if(tmpArray.length > 0){
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Alert: ",
                                    message: "Secure Bag is already exist",
                                    variant: "warning"
                                })
                            );
                            //alert("Secure Bag is already exist");
                        } else {


                            if(bagType == 'Misrouted'){

                                this.dispatchEvent(
                                    new ShowToastEvent({
                                        title: "Alert",
                                        message: "This Bag is not associated with this seal.",
                                        variant: "warning"
                                    })
                                );
                                /* this.exitButton = false;
                                this.isSecureIdManual = true;
                                this.bagView = true;
                                this.sealView = false; 
                                this.mainView = false;
                                this.sealManualId = false; */ 
                            }else{
        
                                //this.bagArray.push(this.currentSecureBags);
                                
                                if(this.currentSecureBags.Seal_Id__c != null && this.currentSecureBags.Seal_Id__c != undefined &&  this.currentSecureBags.Seal_Id__c != '' && this.currentSecureBags.is_Exhibition__c == false ){
                                    
                                    var leftSealIdNames = this.currentSecureBags.Secure_Bag__r.Name;
                                    var leftsealIDValue = this.currentSecureBags.Seal_Id__r.Name;

                                    console.log('leftSealIdNames : '+leftSealIdNames);
                                    console.log('leftsealIDValue : '+leftsealIDValue);
                                

                                    this.dispatchEvent(
                                        new ShowToastEvent({
                                            title: "Error",
                                            message: 'Please unlock the seal for secure bags: ' +' '+ leftSealIdNames + ' ' + ' SealId: ' +' '+ leftsealIDValue ,
                                            //message: 'Please unlock the seal for secure bags',
                                            variant: "error"
                                        })
                                    );
                                    //alert("Secure Bag is already exist");
                                } else {

                                    this.bagArray.unshift(this.currentSecureBags);
                                    for(let i=0;i<this.bagArray.length;i++){
                                        this.bagArray[i].checkId = "true";
                                        console.log('422 this.bagArray[i].: '+this.bagArray[i].Secure_Bag__r.Name);
                                    }

                                    
                                    console.log('for checking bag array after 17. ',this.bagArray);
                                }
                                
                            /*    
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Success",
                                    message: " Scanning complete.....",
                                    variant: "success"
                                })
                            );*/
                            
                            }





                            /*this.bagArray.push(this.currentSecureBags);

                            for(let i=0;i<this.bagArray.length;i++){
                                this.bagArray[i].checkId = "true";
                            }
                            
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Success",
                                    message: " Scanning complete.",
                                    variant: "success"
                                })
                            ); */
                        
                        }
                    } else {

                        if(bagType == 'Misrouted'){
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Alert",
                                    message: "This Bag is not associated with this seal.",
                                    variant: "warning"
                                })
                            );
                        /*  this.exitButton = false;
                            this.isSecureIdManual = true;
                            this.bagView = true;
                            this.sealView = false; 
                            this.mainView = false;
                            this.sealManualId = false;  */
                        }else{

                            //this.bagArray.push(this.currentSecureBags);
                            console.log('this.currentSecureBags.Seal_Id__c :',this.currentSecureBags.Seal_Id__c);
                            
                         /*
                            if(this.currentSecureBags.Seal_Id__c != null && this.currentSecureBags.Seal_Id__c != undefined &&  this.currentSecureBags.Seal_Id__c != '' ){
                                var leftSealID1Names = this.currentSecureBags.Secure_Bag__r.Name;
                                var leftsealID1Value = this.currentSecureBags.Seal_Id__r.Name;

                                console.log('leftSealID1Names : '+leftSealID1Names);
                                console.log('leftsealID1Value : '+leftsealID1Value);
                                    this.dispatchEvent(
                                        new ShowToastEvent({
                                            title: "Error",
                                            message: 'Please unlock the seal for secure bags:  ' + leftSealID1Names +'  SealID:  ' + leftsealID1Value ,
                                            variant: "error"
                                        })
                                    );
                                    //alert("Secure Bag is already exist");
                            }else {

                            
                                this.bagArray.unshift(this.currentSecureBags);
                                for(let i=0;i<this.bagArray.length;i++){
                                    this.bagArray[i].checkId = "true";
                                }
                                
                                console.log('for checking bag array after 17. ',this.bagArray);
                            }
                            
                            */
                            this.bagArray.unshift(this.currentSecureBags);
                                for(let i=0;i<this.bagArray.length;i++){
                                    this.bagArray[i].checkId = "true";
                                }
                        }
                        

                        /*this.bagArray.push(this.currentSecureBags);

                        for(let i=0;i<this.bagArray.length;i++){
                            this.bagArray[i].checkId = "true";
                        }
                    console.log('0casdadasdasd ',JSON.stringify(this.bagArray));
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Success",
                                message: " Scanning completeddd.",
                                variant: "success"
                            })
                        ); */


                        this.isLoading = false;
                    }
                    
                    this.totalBagLength = this.bagArray.length;
                    console.log('currentSecureBags Data ',JSON.stringify(this.currentSecureBags));
                    console.log('result.get(barcodeValue).Seal_Id__c ',result.get(barcodeValue).Seal_Id__c);

                    //added if else by govind for exhibition

                    if(result.get(barcodeValue).is_Exhibition__c == false ){
                       
                        if(result.get(barcodeValue).Seal_Id__c != undefined && result.get(barcodeValue).Seal_Id__c != null && result.get(barcodeValue).Seal_Id__c !=''){
                        console.log('Inside If to check');
                        
                        
                        
                    } else {
                        console.log('Inside else to check');
                        this.updateMisroutedBag.push(result.get(barcodeValue));
                        
                    }

                    }else{
                         this.updateMisroutedBag.push(result.get(barcodeValue));
                    }
                    
                    
                    //this.updateSucessBag.push(result.get(barcodeValue));
                    console.log('for checking SHIPMENT_TRACKING befor upadateScanBagsWithNoseal ',SHIPMENT_TRACKING);
                    if(bagType == 'Misrouted'){
                    upadateScanBagsWithNoseal({     
                        trackingRecord : SHIPMENT_TRACKING,          
                        secureBagList : this.updateMisroutedBag
                    });
                    }


                    console.log('updateMisroutedBag kjhkjhkjhskdfjhkjdhf ',this.updateMisroutedBag);
                    this.defaultAllBagRecords = this.updateMisroutedBag;
                    //console.log('Data selected for scanning complete ',this.defaultAllBagRecords);

                    //this.updateMisroutedBag.push(this.currentSecureBags); 
                    

                    /*if(bagType == 'Misrouted'){
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Alert",
                                message: " : Missrouted Bag.",
                                variant: "warning"
                            })
                        );
                    }*/
                    /*
                    this.exitButton = false;
                    this.isSecureIdManual = true;
                    this.bagView = true;
                    this.sealView = false; 
                    this.mainView = false;
                    this.sealManualId = false; */
                    //enableScanBagForUnlockSealCompleteButton = false;
                }else if(this.currentSecureBags.is_Exhibition__c == true && this.isExhibition == false ){ 

                     console.log('enetred in is is_Exhibition__c true and isExhibition false ');

                    // Check if Consignee_Name_TMS__r data is not available
                    if (this.currentSecureBags.Shipment__r && this.currentSecureBags.Shipment__r.Consignee_Name_TMS__r) {
                        this.currentSecureBags.consigneeName = this.currentSecureBags.Shipment__r.Consignee_Name_TMS__r.Name;
                    } else {
                        this.currentSecureBags.consigneeName = "";
                    }
                    
                    if(this.bagArray.length > 0){
                        const tmpArray = this.bagArray.filter(value => value.Secure_Bag__r.Id === this.currentSecureBags.Secure_Bag__r.Id);
                        if(tmpArray.length > 0){
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Alert: ",
                                    message: "Secure Bag is already exist",
                                    variant: "warning"
                                })
                            );
                            //alert("Secure Bag is already exist");
                        } else {


                            if(bagType == 'Misrouted'){

                                this.dispatchEvent(
                                    new ShowToastEvent({
                                        title: "Alert",
                                        message: "This Bag is not associated with this seal.",
                                        variant: "warning"
                                    })
                                );
                                /* this.exitButton = false;
                                this.isSecureIdManual = true;
                                this.bagView = true;
                                this.sealView = false; 
                                this.mainView = false;
                                this.sealManualId = false; */ 
                            }else{
        
                                //this.bagArray.push(this.currentSecureBags);
                                
                                if(this.currentSecureBags.Seal_Id__c != null && this.currentSecureBags.Seal_Id__c != undefined &&  this.currentSecureBags.Seal_Id__c != ''){
                                    
                                    var leftSealIdNames = this.currentSecureBags.Secure_Bag__r.Name;
                                    var leftsealIDValue = this.currentSecureBags.Seal_Id__r.Name;

                                    console.log('leftSealIdNames : '+leftSealIdNames);
                                    console.log('leftsealIDValue : '+leftsealIDValue);
                                

                                    this.dispatchEvent(
                                        new ShowToastEvent({
                                            title: "Error",
                                            message: 'Please unlock the seal for secure bags: ' +' '+ leftSealIdNames + ' ' + ' SealId: ' +' '+ leftsealIDValue ,
                                            //message: 'Please unlock the seal for secure bags',
                                            variant: "error"
                                        })
                                    );
                                    //alert("Secure Bag is already exist");
                                } else {

                                    this.bagArray.unshift(this.currentSecureBags);
                                    for(let i=0;i<this.bagArray.length;i++){
                                        this.bagArray[i].checkId = "true";
                                        console.log('422 this.bagArray[i].: '+this.bagArray[i].Secure_Bag__r.Name);
                                    }

                                    
                                    console.log('for checking bag array after 17. ',this.bagArray);
                                }
                                
                            /*    
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Success",
                                    message: " Scanning complete.....",
                                    variant: "success"
                                })
                            );*/
                            
                            }





                            /*this.bagArray.push(this.currentSecureBags);

                            for(let i=0;i<this.bagArray.length;i++){
                                this.bagArray[i].checkId = "true";
                            }
                            
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Success",
                                    message: " Scanning complete.",
                                    variant: "success"
                                })
                            ); */
                        
                        }
                    } else {

                        if(bagType == 'Misrouted'){
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Alert",
                                    message: "This Bag is not associated with this seal.",
                                    variant: "warning"
                                })
                            );
                        /*  this.exitButton = false;
                            this.isSecureIdManual = true;
                            this.bagView = true;
                            this.sealView = false; 
                            this.mainView = false;
                            this.sealManualId = false;  */
                        }else{

                            //this.bagArray.push(this.currentSecureBags);
                            console.log('this.currentSecureBags.Seal_Id__c :',this.currentSecureBags.Seal_Id__c);
                            
                         
                            if(this.currentSecureBags.Seal_Id__c != null && this.currentSecureBags.Seal_Id__c != undefined &&  this.currentSecureBags.Seal_Id__c != '' ){
                                var leftSealID1Names = this.currentSecureBags.Secure_Bag__r.Name;
                                var leftsealID1Value = this.currentSecureBags.Seal_Id__r.Name;

                                console.log('leftSealID1Names : '+leftSealID1Names);
                                console.log('leftsealID1Value : '+leftsealID1Value);
                                    this.dispatchEvent(
                                        new ShowToastEvent({
                                            title: "Error",
                                            message: 'Please unlock the seal for secure bags:  ' + leftSealID1Names +'  SealID:  ' + leftsealID1Value ,
                                            variant: "error"
                                        })
                                    );
                                    //alert("Secure Bag is already exist");
                            }else {

                            
                                this.bagArray.unshift(this.currentSecureBags);
                                for(let i=0;i<this.bagArray.length;i++){
                                    this.bagArray[i].checkId = "true";
                                }
                                
                                console.log('for checking bag array after 17. ',this.bagArray);
                            }
                            
                            
                            
                        }
                        

                        /*this.bagArray.push(this.currentSecureBags);

                        for(let i=0;i<this.bagArray.length;i++){
                            this.bagArray[i].checkId = "true";
                        }
                    console.log('0casdadasdasd ',JSON.stringify(this.bagArray));
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Success",
                                message: " Scanning completeddd.",
                                variant: "success"
                            })
                        ); */


                        this.isLoading = false;
                    }
                    
                    this.totalBagLength = this.bagArray.length;
                    console.log('currentSecureBags Data ',JSON.stringify(this.currentSecureBags));
                    console.log('result.get(barcodeValue).Seal_Id__c ',result.get(barcodeValue).Seal_Id__c);

                    //added if else by govind for exhibition

                    if(result.get(barcodeValue).is_Exhibition__c == false ){
                       
                        if(result.get(barcodeValue).Seal_Id__c != undefined && result.get(barcodeValue).Seal_Id__c != null && result.get(barcodeValue).Seal_Id__c !=''){
                        console.log('Inside If to check');
                        
                        
                        
                    } else {
                        console.log('Inside else to check');
                        this.updateMisroutedBag.push(result.get(barcodeValue));
                        
                    }

                    }else{
                         this.updateMisroutedBag.push(result.get(barcodeValue));
                    }
                    
                    
                    //this.updateSucessBag.push(result.get(barcodeValue));
                    console.log('for checking SHIPMENT_TRACKING befor upadateScanBagsWithNoseal ',SHIPMENT_TRACKING);
                    if(bagType == 'Misrouted'){
                    upadateScanBagsWithNoseal({     
                        trackingRecord : SHIPMENT_TRACKING,          
                        secureBagList : this.updateMisroutedBag
                    });
                    }


                    console.log('updateMisroutedBag kjhkjhkjhskdfjhkjdhf ',this.updateMisroutedBag);
                    this.defaultAllBagRecords = this.updateMisroutedBag;
                    //console.log('Data selected for scanning complete ',this.defaultAllBagRecords);

                    //this.updateMisroutedBag.push(this.currentSecureBags); 
                    

                    /*if(bagType == 'Misrouted'){
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Alert",
                                message: " : Missrouted Bag.",
                                variant: "warning"
                            })
                        );
                    }*/
                    /*
                    this.exitButton = false;
                    this.isSecureIdManual = true;
                    this.bagView = true;
                    this.sealView = false; 
                    this.mainView = false;
                    this.sealManualId = false; */
                    //enableScanBagForUnlockSealCompleteButton = false;
                }



            }

            }).catch(error =>{ 
                if (error) { 
                    if (Array.isArray(error.body)) {
                        this.erorrmessage = error.body.map(e => e.message).join(', ');
                    } else if (typeof error.body.message === 'string') {
                        this.erorrmessage = error.body.message;
                    }  

                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Alert:",
                            message: this.erorrmessage,
                            variant: "error"
                        })
                    );
                } 
            }).finally(()=>{
                this.isLoading = false;
            });
        } 
        

    }
    
    
    
    handleLocationChange(event) { 
        
        this.isLoading = true;
        this.awbNumber = '';
        this.showAwbSearchButton = false;

        if (event.target.value == 'Hub') { 
            this.ishub = true;
            this.isAirport = false;
            this.isVehicle = false;
            this.isVault = false;
             this.isExhibition = false; 
            SHIPMENT_TRACKING.Hub__c = '';
            SHIPMENT_TRACKING.Location__c = event.target.value
            this.isLocation = true; 
            this.scanbag = true;
            this.enableUnlockSealCompleteButton = true;
            this.show_SB_Button=false;
            console.log('for checking SHIPMENT_TRACKING at start ',SHIPMENT_TRACKING);

        } else if (event.target.value == 'Port') {
            this.ishub = false;
            this.isVehicle = false;
            this.isVault = false;
             this.isExhibition = false;
            SHIPMENT_TRACKING.Airport__c = '';
            SHIPMENT_TRACKING.Location__c = event.target.value
            this.isAirport = true;
            this.isLocation = true; 
            this.scanbag = false;
            this.enableUnlockSealCompleteButton = false;
            this.show_SB_Button=false;

        } else if (event.target.value == 'Vehicle')
        {
            this.ishub = false;
            this.isAirport = false;
            this.isVault = false;
             this.isExhibition = false;
            SHIPMENT_TRACKING.BVC_Vehicle__c = '';
            SHIPMENT_TRACKING.Location__c = event.target.value
            this.isVehicle = true;
            this.isLocation = true;
            this.scanbag = true;
            this.enableUnlockSealCompleteButton = true;
            this.show_SB_Button=true;

        } else if (event.target.value =='Vault')
        {  this.ishub = false;
            this.isAirport = false; 
            this.isVehicle = false;
             this.isExhibition = false;
            SHIPMENT_TRACKING.Vaults__c= '';
            SHIPMENT_TRACKING.Location__c = event.target.value
            this.isVault = true;
            this.isLocation = true;
            this.scanbag = true;
            this.enableUnlockSealCompleteButton = true;
            this.show_SB_Button=false;
        }
        else if (event.target.value =='Exhibition')
        {  this.ishub = false;
            this.isAirport = false; 
            this.isVehicle = false;
            this.isVault = false;
            SHIPMENT_TRACKING.Exhibition__c = '';
            SHIPMENT_TRACKING.Location__c = event.target.value
            this.isExhibition = true;
            this.isLocation = true; 
            this.scanbag = true;
            this.enableUnlockSealCompleteButton = true;
            this.show_SB_Button=false;
            console.log('entered in exhibition');
        }
         else { 
            this.ishub = false; 
            this.isAirport = false; 
            this.isVehicle = false;
            this.isVault = false;
            this.isExhibition = false;
            this.isLocation = false;
            SHIPMENT_TRACKING.Hub__c = ''; 
            SHIPMENT_TRACKING.Airport__c = '';
            SHIPMENT_TRACKING.BVC_Vehicle__c = '';
            SHIPMENT_TRACKING.Vaults__c = '';
            SHIPMENT_TRACKING.Exhibition__c = '';
            //SHIPMENT_TRACKING.Location__c = event.target.value;
            SHIPMENT_TRACKING.Location__c = 'Tansit Hub';
            this.scanbag = true;
            this.show_SB_Button=false;
            console.log('for checking SHIPMENT_TRACKING at start ',SHIPMENT_TRACKING);

        }

        if (event.target.value == 'Out for Delivery') {
            this.isSealButtonDisable = true;
        }else{
            this.isSealButtonDisable = false;
        }

        // Disable Spinner
        this.isLoading  = false;
    }

    handleHubChange(event) {        
        SHIPMENT_TRACKING.Hub__c = event.target.value; 
        this.value = event.target.value;
    }
    handleExhibitionChange(event) {        
        SHIPMENT_TRACKING.Exhibition__c = event.target.value; 
       
    }

    handleAirportChange(event) {
          this.selectedAirport = event.target.value;
          
          
        SHIPMENT_TRACKING.Airport__c = event.target.value;

         if(!this.selectedAirport){
            this.showToast('Error','please select an airport.','error');
        }

          if(this.selectedAirport){
               // this.showAwbSearchButton = true;
                  const value = event.detail.value;

            if(value){
                this.showAirlineModal = true;   // open modal
            }
            } else {
                this.showAwbSearchButton = false;
            }
    }
  handleAwbChange(event){
    this.awbNumber = event.target.value.trim();
}
handleAwbEnter(event) {
    if (event.key === 'Enter') {
        this.handleAwbSearch();
    }
}
handleAwbPrefixChange(event){
    this.awbPrefix = event.target.value.trim();
}

handleAwbSearch(){

    this.trunkList = [];
    this.selectedTrunks = [];
    this.trunkRemarks = {};
    this.showAwbTable = false;


    if(!this.selectedAirport){
        this.showToast('Error','please select an airport.','error');
        return;
    }

    if(!this.awbNumber){
        this.showToast('Error','Please enter AWB number.','error');
        return;
    }

    this.isLoading = true;

    fetchTrunksByAwb({ awbNumber : this.awbNumber,awbPrefix:this.awbPrefix })
    .then(result=>{

        if(!result || result.length === 0){
            this.showToast('Error','Record not found.','error');
            return;
        } 

        // Select all by default
     /*  this.trunkList = result.map(record => ({
            Id: record.Id,   // 👈 explicitly assign
            Name: record.Name,
            RecordType: record.RecordType,
            Left_Seal__r: record.Left_Seal__r,
            isSelected: true,
            remark: ''
        }));  */
       /*
        this.trunkList = result.map(record => ({
            Id: record.Id,
            Name: record.Name,
            RecordTypeName: record.RecordType ? record.RecordType.Name : '',
            SealName: record.Left_Seal__r ? record.Left_Seal__r.Name : '',
            Origin: record.Linehaul_Tracking__r ? record.Linehaul_Tracking__r.Origin__c : '',
            Destination: record.Linehaul_Tracking__r ? record.Linehaul_Tracking__r.Destination__c : '',
            NoOfPackages: record.Number_of_SB__c ? record.Number_of_SB__c : '',
            UserHub: record.User_Hub__c,
            isSelected: true,
            remark: ''
        }));  */

        this.trunkList = result.map(record => ({
            Id: record.Id,
            trunkName : record.trunkName,
            RecordTypeName: record.RecordTypeName,
            SealName: record.SealName,
            Origin: record.Origin,
            Destination: record.Destination,
            NoOfPackages: record.NoOfPackages,
            UserHub: record.User_Hub__c,
            CargoType: record.CargoType,
            isSelected: true,
            remark: ''
        }));

        console.log('trunkList length:', this.trunkList.length);
console.log('trunkList data:', JSON.stringify(this.trunkList));

      this.selectedTrunks = [...this.trunkList.map(t => t.Id)];
console.log('Assigned:', JSON.stringify(this.selectedTrunks));

        this.showAwbTable = true;

    })
    .catch(error=>{
        this.showToast('Error', error.body?.message || 'Error','error');
    })
    .finally(()=>{
        this.isLoading = false;
    });
}

validateAwbFormat(awb){
    const regex = /^[0-9]{3}-?[0-9]{8}$/;
    return regex.test(awb);
}

get remarkOptions(){
    return [
        { label: 'Offloaded', value: 'Offloaded' },
        { label: 'Not Accepted By Airline', value: 'Not Accepted By Airline' },
        { label: 'Flight Delay arrival', value: 'Flight Delay arrival' },
        { label: 'Non Schedule Flights', value: 'Non Schedule Flights' }
    ];
}
handleRemarkChange(event){

    const trunkId = event.target.dataset.id;
    const value = event.detail.value;

    this.trunkList = this.trunkList.map(trunk => {
        if(trunk.Id === trunkId){
            return {
                ...trunk,
                remark: value   // ✅ update correct field
            };
        }
        return trunk;
    });

    console.log('Updated trunkList:', JSON.stringify(this.trunkList));
}

handleCheckboxChange(event) {

    const trunkId = event.target.dataset.id;
    const checked = event.target.checked;

    console.log('Clicked trunkId:', trunkId);
    console.log('Checked:', checked);

    // Update selection inside trunkList
    this.trunkList = this.trunkList.map(trunk => {
        if (trunk.Id === trunkId) {
            return {
                ...trunk,
                isSelected: checked
            };
        }
        return trunk;
    });

    console.log('Updated trunkList:', JSON.stringify(this.trunkList));
}
handleComplete(){
   /*
    if(this.selectedTrunks.length === 0){
        this.showToast('Error','Select at least one record.','error');
        return;
    }  */
    console.log('SelectedTrunks:', this.selectedTrunks);
    console.log('All trunkList:', JSON.stringify(this.trunkList));

    // Deselected trunks
      const selectedRows = this.trunkList.filter(t => t.isSelected);
      const deselectedRows = this.trunkList.filter(t => !t.isSelected);
      

        console.log('Total trunkList:', this.trunkList.length);
        console.log('Selected count:', selectedRows.length);
        console.log('Deselected count:', deselectedRows.length);

        console.log('SelectedRows:', JSON.stringify(selectedRows));
        console.log('DeselectedRows:', JSON.stringify(deselectedRows));

        // At least one selected validation
        /*
        if (selectedRows.length === 0) {
            this.showToast('Error', 'Select at least one record.', 'error');
            return;
        } */
         const trunkRemarks = {};
        // Remark required only for deselected
        for (let trunks of deselectedRows) {
            if (!trunks.remark || trunks.remark.trim() === '') {
                console.log('remarks'+ trunks.remark);
                this.showToast('Error', 'Remark required for deselected records.', 'error');
                return;
            }
             trunkRemarks[trunks.Id] = trunks.remark;
        }

    this.isLoading = true;

       const selectedIds = selectedRows.map(t => t.Id);
        const deselectedIds = deselectedRows.map(t => t.Id);

        


    completeAwbProcess({
        selectedTrunks : selectedIds,
        deselectedTrunks : deselectedIds,
        trunkRemarks : trunkRemarks,
        awbNumber : this.awbNumber,
        airportId : this.selectedAirport
        
    })
    .then(()=>{
        this.showToast('Success','Process completed successfully.','success');
        this.resetAwbSection();
    })
    .finally(()=>{
        this.isLoading = false;
    });
    this.showAirlineModal = false;
}
resetAwbSection() {

    this.awbNumber = '';
    this.awbPrefix ='';
    this.trunkList = [];
    this.selectedTrunks = [];
    this.showAwbTable = false;
    this.isLoading = false;

}
handleCancelAirline(){
    this.showAirlineModal = false;
    this.resetAwbSection();
}

    
    
    handleVehicleChange(event){
        SHIPMENT_TRACKING.BVC_Vehicle__c = event.target.value;
        console.log('687 SHIPMENT_TRACKING.BVC_Vehicle__c:'+SHIPMENT_TRACKING.BVC_Vehicle__c);
        if(SHIPMENT_TRACKING.BVC_Vehicle__c!=null && SHIPMENT_TRACKING.BVC_Vehicle__c!='')
        {
            console.log('690 BVC_Vehicle__c Not null and not blank');
            if(this.SPSealId!=null && this.SPSealId!='')
                {
                    console.log('693 SPSealId Not null and not blank');
                    this.show_SB_Button =false;
                } 
        }
        else
        {
            console.log('720 BVC_Vehicle__c is null OR blank');
            this.show_SB_Button =true;
        }
        /*
        if(SHIPMENT_TRACKING.BVC_Vehicle__c!=null && SHIPMENT_TRACKING.BVC_Vehicle__c!='')
        {
            if(this.SPSealId!=null && this.SPSealId!='')
            {
                this.show_SB_Button ==false;
            } 
            else 
            {
                this.show_SB_Button =true
            }
        }
        else
        {
            this.show_SB_Button =true
        }
        */
        //this.isVehicleId = event.target.value;
        
    }
    // added on Dec 27 2024 by imran
    handleSealIdChange(event){
        let sealId = event.detail;
        console.log('687 sealId:'+sealId.rec.val);
        console.log('687 sealId:'+sealId.rec.text);
        this.SPSealId = sealId.rec.text;
        if(this.SPSealId!=null && this.SPSealId!='')
        {
            console.log('720 SPSealId Not null and not blank');
            if(SHIPMENT_TRACKING.BVC_Vehicle__c!=null && SHIPMENT_TRACKING.BVC_Vehicle__c!='')
            {
                console.log('727 BVC_Vehicle__c Not null and not blank');
                this.show_SB_Button =false;
            }
        }
        else
        {
            console.log('720 SPSealId is null OR blank');
            this.show_SB_Button =true;
        }
        /*
        if(this.SPSealId!=null && this.SPSealId!='')
        {
            if(SHIPMENT_TRACKING.BVC_Vehicle__c!=null && SHIPMENT_TRACKING.BVC_Vehicle__c!='')
            {
                this.show_SB_Button ==false;
            } 
            else 
            {
                this.show_SB_Button =true
            }
        }
        else
        {
            this.show_SB_Button =true
        }
        */
    }  
    // upto here added on Dec 27 2024 by imran  
    handleVaultChange(event) {        
        SHIPMENT_TRACKING.Vaults__c	= event.target.value; 
        this.isVaultId = event.target.value;
        console.log('record::'+this.isVaultId);
    }

    handleSealIDManualChange(event) { 
        this.sealManualId = event.target.value; 
        this.sealManualId = this.sealManualId.trim();
        if (this.sealManualId != '' && this.sealManualId != null) {
            this.sealID = this.sealManualId.toUpperCase();  
            this.fetchSealBagByID(this.sealID);
          
        }  
    } 

    handleSecureManualChange(event){ 
        this.secureBagManualId = event.target.value; 
        this.secureBagManualId = this.secureBagManualId.trim();
        if (this.secureBagManualId != '' && this.secureBagManualId != null) {
            this.secureBagID = this.secureBagManualId.toUpperCase();
            //this.secureBagID = this.secureBagManualId;
            console.log('865 to check this.bagInformation.shipmentRecordMap ',this.bagInformation.shipmentRecordMap);
            if(this.bagInformation.shipmentRecordMap && this.normalBagButton === false){ 
                this.fetchSecureBagByID(this.secureBagID,this.bagInformation.shipmentRecordMap,'Misrouted');
            } 

            if(this.normalBagButton === true){ 
                this.fetchSecureBagByID(this.secureBagID,'','bag');
            } 
        } 
        //this.secureBagManualId = '';
        this.handleResetForSecureBag(event)
    }



    handleResetForSecureBag(event)
    {
        event.target.value = '';
    }
    beginScanning() { 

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
     
    }
    
    sealIDScanning() {
        this.isLoading  = true; 
        this.mainView = false;
        this.sealView = true; 
        this.bagView = false;
        this.isHubUser = false;
        this.isCountMismatch = false;

        if (this.barcodeScanner.isAvailable()) { 

            this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => { 
                this.sealID = scannedBarcode.value;
                this.isSealIdManual = false;
                this.isSecureIdManual = false; 
                if (this.sealID != '' && this.sealID != null) {
                    this.fetchSealBagByID(this.sealID); 
                }
                
            }).catch((erorr) => {
                //console.log("===== sealIDScanning Error ====",erorr); 
                if (erorr) {  
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Information ",
                            message: "Secure bag record not found. Requesting you to re-scan or enter manually.",
                            variant: "information"
                        })
                    );
                } 
                this.barcodeScanner.endCapture(); 
                this.sealManualId = '';
                this.sealView = true; 
                this.isSealIdManual = true;
                this.isSecureIdManual = false; 

            }).finally(() => { 
                this.barcodeScanner.endCapture();
                this.isLoading  = false; 
            });
            
        } else { 
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Scanner not available or turned off.",
                    variant: "information"
                })
            );
             
            this.isSealIdManual = true;
            this.isSecureIdManual = false;
            this.sealView = true;           
        } 
        this.isLoading  = false;
    }

    unlocksealId() { 
        this.bagLockStatus = 'Unlock';
        this.isLoading  = true;
        this.normalBagButton = false;
        this.isSecureIdManual = true;
        this.bagView = true;
        this.sealView = false; 
        this.mainView = false;
        this.sealManualId = false;
        this.isCountMismatch = false; 
        this.isHubUser = false;

        if (this.barcodeScanner.isAvailable()) { 

            this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => { 
                this.secureBagID = scannedBarcode.value;
                this.isSealIdManual = false;
                this.isSecureIdManual = false;
                if (this.secureBagID != '' && this.secureBagID != null) {
                    if(this.bagInformation.shipmentRecordMap){ 
                        this.fetchSecureBagByID(this.secureBagID, this.bagInformation.shipmentRecordMap,'Misrouted'); 
                    }
                } 
            }).catch((erorr) => {  
                if (erorr) {  
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Information ",
                            message: "Secure bag record not found. Requesting you to re-scan or enter manually.",
                            variant: "information"
                        })
                    );
                } 
                this.barcodeScanner.endCapture();
                this.isSealIdManual = false;
                this.isSecureIdManual = true;
                this.bagView = true;
                this.sealView = false; 
                this.mainView = false;
                this.sealManualId = false;  
                this.normalBagButton = false;

            }).finally(() => { 
                this.barcodeScanner.endCapture();               
                this.normalBagButton = false; 
                this.isLoading  = false; 
            });
            
        } else { 
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Scanner not available or turned off.",
                    variant: "information"
                })
            );
            this.isSealIdManual = false;
            this.isSecureIdManual = true;
            this.bagView = true;
            this.sealView = false; 
            this.mainView = false;
            this.sealManualId = false;            
            this.normalBagButton = false;
            this.isLoading  = false; 
        } 
    }

 

    bagScanning() {  

  if (this.isVault && (!this.isVaultId || this.isVaultId === '')) {
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Validation Error',
                message: 'Please select a Vault before scanning.',
                variant: 'error'
            })
        );
        return;
    }

        this.isLoading = true;
        this.normalBagButton = true;
        this.isSecureIdManual = true;
        this.bagView = true;
        this.sealView = false; 
        this.mainView = false;
        this.isCountMismatch = false;
        
        if (this.barcodeScanner.isAvailable()) {
            
            this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => { 
                this.secureBagID = scannedBarcode.value; 
                this.isSealIdManual = false;
                this.isSecureIdManual = false; 
                if (this.secureBagID != '' && this.secureBagID != null) { 
                    this.fetchSecureBagByID(this.secureBagID, '','bag'); 
                } 
                
            }).catch((erorr) => {  
                if (erorr) {  
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Information ",
                            message: "Secure bag record not found. Requesting you to re-scan or enter manually."+JSON.stringify(erorr),
                            variant: "information"
                        })
                    );
                } 
                this.barcodeScanner.endCapture(); 
                this.bagView = true;
                this.sealView = false; 
                this.mainView = false;
                this.sealManualId = false;  
                this.isSealIdManual = false;
                this.isSecureIdManual = true;

            }).finally(() => { 
                this.barcodeScanner.endCapture();               
                this.normalBagButton = true;
                this.isLoading  = false; 
            });
            
        } else {  
             this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Scanner not available or turned off.",
                    variant: "information"
                })
            );
            this.isSecureIdManual = true;
            this.normalBagButton = true;
            this.isSealIdManual = false; 
            this.bagView = true;
            this.sealView = false; 
            this.mainView = false;
            this.sealManualId = false; 
            this.isLoading  = false;
        } 
        
    }
    
    scanningCompleted() { 

        this.enableScanBagForUnlockSealCompleteButton = true;

        LoggedInUserHub().then(result=>{
            console.log(`hub iwerwerd hydrabad Scanning Complete ${result}`);
            this.hubId = result.HubId;
            this.hubName = result.HubName;
            
        }).catch(error=>{
            console.log(`error occure ${error}`);
        });


        this.isLoading = true;
        
        //alert('this.updateSucessBag '+this.updateSucessBag);
        //alert('JSON.Stringfy(this.bagInformation.shipmentRecordMap) '+JSON.stringify(this.bagInformation.shipmentRecordMap));

        if(this.bagCount != 0 &&  this.bagLockStatus != ''){
            this.isCountMismatch = true;
            this.isSecureIdManual = false;
            this.bagView = false;
            this.sealView = false; 
            this.mainView = false;
            this.sealManualId = false;            
            this.bagCount = this.bagInformation.numberOfBag - this.bagCount;
            this.isLoading = false;
        }else{ 
            updateSecureBag({
                trackingRecord : SHIPMENT_TRACKING,
                secureBagList : this.updateSucessBag.length > 0 ? this.updateSucessBag : Object.values(this.bagInformation.shipmentRecordMap) ,
                shipmetWrapData : this.bagInformation,
                lockStatus : this.bagLockStatus,
                sealId : this.SPSealId 
            }).then(data=>{ 

                let misRoutArray =[];
          // this.misRoutArray =[];
            let routArray = [];
            console.log(`for checking hub id after debug ${this.hubId}`);
            let tmpHubId = this.hubId;
            for(let i=0 ;i<this.bagArray.length;i++){
                let obj = new Object(this.bagArray [i]);
                console.log(`id chekcing now ${obj.Shipment__r.Destination_Hub__c}`);
                //console.log('for checking obj.Seal_Id__r.Name ',obj.Seal_Id__r.Name);
                //console.log('for checking obj.Seal_Id__r.Name ',obj.Seal_Id__r.Name);
                if((tmpHubId === obj.Shipment__r.Destination_Hub__c) || (tmpHubId === obj.Shipment__r.Origin_Hub__c)){
                    routArray.push(obj.Secure_Packaging_Identifier__c);
                }else{
                    misRoutArray.push(obj.Secure_Packaging_Identifier__c);
                }
                
            }
            console.log(`for check me misrouted check value ${misRoutArray}`);
            console.log(`for check me routed check value new ${routArray}`);
            if(routArray.length>0){
                this.dispatchEvent(
                new ShowToastEvent({
                    title: "Success",
                    message: 'Scanning Completed for Bags '+routArray,
                    variant: "success"
                })
            );   
            }
            
            if(misRoutArray.length>0){
                    this.dispatchEvent(
                new ShowToastEvent({
                    title: "Alert",
                    message: 'Misrouted Bags : '+ misRoutArray +' Scanned',
                    variant: "Warning"
                })
            ); 
            }
            
            
            this.bagLockStatus ='';  
            }).catch(error=>{ 
                if (error) { 
                    if (Array.isArray(error.body)) {
                        this.erorrmessage = error.body.map(e => e.message).join(', ');
                    } else if (typeof error.body.message === 'string') {
                        this.erorrmessage = error.body.message;
                    } 
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Information",
                            message: this.erorrmessage,
                            variant: "Information"
                        })
                    );
                    
                }  
                 

            }).finally(() => { 
                this.isCountMismatch = false;
                this.isSecureIdManual = false;
                this.bagView = false;
                this.sealView = false; 
                this.mainView = true;
                this.sealManualId = false;
                this.bagCount = '';
                this.bagInformation = '';
                this.bagInformation ='';
                this.sealID = '';
                this.sealManualId = '';
                this.secureBagID = '';
                this.secureBagManualId = '';
                this.currentSecureBags = '';
                this.totalBagLength = '';
                this.updateSucessBag = [];
                this.normalBagButton = false;
                this.isHubUser = false;
                this.isLoading = false;
                this.isSealButtonDisable = false;
                this.bagArray = [];
                this.sealArray = [];
                
                setTimeout(function(){
                    window.location.reload();
                }, 2000);

                //window.location.reload();
            });
        } 
    } 

    cancelProcess(){
        this.isCountMismatch = false;
        this.isSecureIdManual = true;
        this.bagView = true;
        this.sealView = false; 
        this.mainView = false;
        this.sealManualId = false; 
        this.normalBagButton = false;
        this.updateSucessBag = [];
        this.isHubUser = false;
    }

    updateBag(){
        this.disabledPartialScanBagUnderSeal = true;
        LoggedInUserHub().then(result=>{
            console.log(`hub id updateBag ${result}`);
            this.hubId = result.HubId;
            
        }).catch(error=>{
            console.log(`error occure ${error}`);
        });

        this.isLoading = true;
        
        console.log('for checking SHIPMENT_TRACKING : ',SHIPMENT_TRACKING);

        updateSecureBag({
            trackingRecord : SHIPMENT_TRACKING,
            secureBagList : this.updateSucessBag.length > 0 ? this.updateSucessBag : Object.values(this.bagInformation.shipmentRecordMap) , 
            shipmetWrapData : this.bagInformation,
            lockStatus : this.bagLockStatus,
            sealId : this.SPSealId 
        }).then(data=>{ 
           

            let misRoutArray =[];
       //this.misRoutArray =[];
            let routArray = [];
            console.log(`for checking hub id after debug ${this.hubId}`);
            let tmpHubId = this.hubId;
            for(let i=0 ;i<this.updateSucessBag.length;i++){
                let obj = new Object(this.updateSucessBag[i]);
                console.log(`id chekcing now ${obj.Shipment__r.Destination_Hub__c}`);
                
                if((tmpHubId === obj.Shipment__r.Destination_Hub__c) || (tmpHubId === obj.Shipment__r.Origin_Hub__c)){
                    routArray.push(obj.Secure_Packaging_Identifier__c);
                }else{
                    misRoutArray.push(obj.Secure_Packaging_Identifier__c);
                }
                
            }
            console.log(`for check me misrouted check value ${misRoutArray}`);
            console.log(`for check me routed check value new ${routArray}`);
            if(routArray.length>0){
                this.dispatchEvent(
                new ShowToastEvent({
                    title: "Success",
                    message: 'Scanning Completed for Bags '+routArray,
                    variant: "success"
                })
            );   
            }
            
            if(misRoutArray.length>0){
                    this.dispatchEvent(
                new ShowToastEvent({
                    title: "Alert",
                    message: 'Misrouted Bags : '+misRoutArray+' Scanned',
                    variant: "Warning"
                })
            ); 
            }
              
        }).catch(error=>{ 
            if (error) { 
                if (Array.isArray(error.body)) {
                    this.erorrmessage = error.body.map(e => e.message).join(', ');
                } else if (typeof error.body.message === 'string') {
                    this.erorrmessage = error.body.message;
                } 
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Information",
                        message: this.erorrmessage,
                        variant: "Information"
                    })
                );
                
            } 
        }).finally(() => { 
            this.isCountMismatch = false;
            this.isSecureIdManual = false;
            this.bagView = false;
            this.sealView = false; 
            this.mainView = true;
            this.sealManualId = false;
            this.bagCount = 0;
            this.bagInformation = '';
            this.bagInformation ='';
            this.sealID = '';
            this.sealManualId = '';
            this.secureBagID = '';
            this.secureBagManualId = '';
            this.currentSecureBags = '';
            this.normalBagButton = false;
            this.isHubUser = false;
            this.updateSucessBag = [];
            this.isLoading = false;

            setTimeout(function(){
                window.location.reload();
             }, 2000);

            //window.location.reload();
        }); 
        
    }


    scanningEnd() { 
        var checkLeftSealCount = 0;
        var leftSealNames = '';
        
        LoggedInUserHub().then(result => {
            console.log(`hub id updateNormalBag ${result}`);
            this.hubId = result.HubId;
        }).catch(error => {
            console.log(`error occured ${error}`);
        });
    
        for (var i = 0; i < this.updateMisroutedBag.length; i++) {            
            if (this.updateMisroutedBag[i].Seal_Id__c != null) {
                checkLeftSealCount++;
                console.log('Not Null');
            } else {
                console.log('Null');
            }
        }
    
        console.log('checkLeftSealCount :' + checkLeftSealCount);
        console.log('leftSealNames :' + leftSealNames);
    
        this.isLoading = true;
    
        if (this.bagCount != 0) {
            this.isCountMismatch = true;
            this.isSecureIdManual = false;
            this.bagView = false;
            this.sealView = false; 
            this.mainView = false;
            this.sealManualId = false;
            this.bagCount = this.bagInformation.numberOfBag - this.bagCount;
            this.isLoading = false;
        } else {
            console.log(`@@@trackimg record data is ${JSON.stringify(SHIPMENT_TRACKING)}`);
            console.log(`@@@ secure bag list  ${JSON.stringify(this.updateMisroutedBag)}`);
            console.log('1226 this.SPSealId :' + this.SPSealId);
    
            
            updateNormalBag({
                trackingRecord: SHIPMENT_TRACKING,
                secureBagList: this.updateMisroutedBag,
                isVaults: this.isVaultId,
                sealId: this.SPSealId
            }).then(data => { 
                console.log('1901 data dsbhjdbsfj', data);
                this.misRoutArray = [];
                let routArray = [];
                console.log(`for checking hub id after debug ${this.hubId}`);
                let tmpHubId = this.hubId;
    
                for (let i = 0; i < this.updateMisroutedBag.length; i++) {
                    let obj = new Object(this.updateMisroutedBag[i]);
                    console.log(`id checking now ${obj.Shipment__r.Destination_Hub__c}`);
                    console.log(`id checking now ${obj.Shipment__r.Origin_Hub__c}`);
    
                    if ((tmpHubId === obj.Shipment__r.Destination_Hub__c) || (tmpHubId === obj.Shipment__r.Origin_Hub__c)) {
                        routArray.push(obj.Secure_Packaging_Identifier__c);
                    } else {
                        this.misRoutArray.push(obj.Secure_Packaging_Identifier__c);
                    }
                }
    
                console.log(`for check me misrouted check value ${this.misRoutArray}`);
                console.log(`for check me misrouted check value new ${routArray}`);
    
                if (routArray.length > 0) {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: 'Scanning Completed for Bags ' + routArray,
                            variant: "success"
                        })
                    );   
                }
    
                if (this.misRoutArray.length > 0) {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Alert",
                            message: 'Misrouted Bags ' + this.misRoutArray + ' Scanned',
                            variant: "warning"
                        })
                    ); 
                }
    
            }).catch(error => { 
                if (error) { 
                    if (Array.isArray(error.body)) {
                        this.erorrmessage = error.body.map(e => e.message).join(', ');
                        console.log('1946 Error Message 1 ===> ', this.erorrmessage);
                    } else if (typeof error.body.message === 'string') {
                        this.erorrmessage = error.body.message;
                        console.log('Error Message 2 ===> ', this.erorrmessage);
                    } 
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Information",
                            message: this.erorrmessage,
                            variant: "info"
                        })
                    );
                }  
            }).finally(() => { 
                this.isCountMismatch = false;
                this.isSecureIdManual = false;
                this.bagView = false;
                this.sealView = false; 
                this.mainView = true;
                this.sealManualId = false;
                this.bagCount = 0;
                this.bagInformation = '';
                this.sealID = '';
                this.secureBagID = '';
                this.secureBagManualId = '';
                this.currentSecureBags = '';
                this.normalBagButton = false;
                this.updateSucessBag = [];
                this.isHubUser = false;
                this.isLoading = false;
                this.isSealButtonDisable = false;
                this.bagArray = [];
                this.totalBagLength = '';
                this.sealArray = [];
    
                setTimeout(function () {
                    window.location.reload();
                }, 2000);
            });
        }     
    }
    showToast(title, message, variant) {
    this.dispatchEvent(
        new ShowToastEvent({
            title: title,
            message: message,
            variant: variant
        })
    );
}

    
}
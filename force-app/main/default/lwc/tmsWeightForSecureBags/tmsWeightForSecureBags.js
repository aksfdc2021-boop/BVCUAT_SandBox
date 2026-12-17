import {LightningElement, api, track, wire} from 'lwc';
import {getBarcodeScanner} from 'lightning/mobileCapabilities';
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c';
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import createUpdateRecord from "@salesforce/apex/TMS_WeightForSecureBagController.createUpdateRecord";
import photoUpload from "@salesforce/apex/TMS_WeightForSecureBagController.photoUpload";
import fetchSecureBagData from "@salesforce/apex/TMS_WeightForSecureBagController.fetchSecureBagData";
import getUserInfo from '@salesforce/apex/TMS_WeightForSecureBagController.getUserInfo';
import { NavigationMixin } from 'lightning/navigation';

export default class TmsWeightForSecureBags extends LightningElement {

    @api recordId;
    @track isAll = false;
    @track scanBag = false;
    @track isLoad = false;
    @track secureBagID = '';
    @track weightNumber = '';
    @track weightName = '';
    @track secureBagData = [];
    @track len = '';
    @track width = '';
    @track height = '';
    @track volumetricWeight = '';
    @track isPhotoUpload = false;
    @track photoUploadOnweight = '';
    @track bagRecords = [];
    @track scannedBagData = '';
    @track checkShipment = false;
    @track shipId = '';
    @track weightId = '';
    @track isPhotoUpload = false;
    @track imageToSave = '';
		@track checkPhotoUpload = false;
    @track bagName = '';
    @track bagRecId = '';
    @track fillAllData = false;
		@track bagLength = '';
    @track bagWidth = '';
    @track bagHeight = '';
    @track BVCGrossWeightManualOnBag = '';
    @track numberOfBagsOnShipment = '';
    @track numberOfScannedBags = '';
    @track netWeightValidationCheck = false;
    
    @track weightRecords =[];
    @track username = '';
    @track latitude;
	@track longitude;
		
    @track temp = false;

    @track weightListSecBagMap = {};
    @track shipmentWeightMap = {};

    @wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }

    connectedCallback() {

        
        this.beginScanning();             //Originally worked this for mobile app   
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                this.latitude = position.coords.latitude;
                this.longitude = position.coords.longitude;
            },
            (error) => {
                console.error(error);
                this.showToast('Error', 'Error getting location.', 'error');
            }
        );
        this.currentDate = new Date().toLocaleString();
        console.log('this.currentDate : ',this.currentDate);

        //this.temp = true;         //Comment it after unit testing done
        //this.scanBag = true;      //Comment it after unit testing done
        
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
        this.bagScanning();

    }

    bagScanning() {
           if (this.barcodeScanner.isAvailable()) {
            this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => {
                this.secureBagID = scannedBarcode.value;
                if (this.secureBagID != null && this.secureBagID != '') {
                    this.isLoad = true;
                    this.isAll = true;
                    this.fetchBagByID(this.secureBagID);
                }

            }).catch((error) => {
                this.barcodeScanner.endCapture();

                this.showToast('Information', 'Failed to scan barcode, try again', 'warning');

                this.isLoad = false;
                this.scanBag = true;
                

            }).finally(() => {
                this.barcodeScanner.endCapture();
                this.isLoad = false;
                
            });

        } else {
            
            this.showToast('Information', 'Scanner not available or turned off', 'information');
            
            this.isLoad = false;
            this.scanBag = false;
            this.isAll = false;
        }
    }

    fetchBagByID(barcodeValue) {
        console.log('barcodeValue '+barcodeValue);

        if (barcodeValue != null) {
            fetchSecureBagData({
                bagId: barcodeValue
            }).then(data => {
                //alert('Secure Bag Data From apex => '+data);
                if(data != null || data != undefined){
                
				this.bagName = data.Name;
                this.bagRecId = data.Id;
                this.numberOfBagsOnShipment = data.Shipment__r.Number_of_Secure_Bags__c;
                console.log('data.Shipment__r.Number_of_Secure_Bags__c '+data.Shipment__r.Number_of_Secure_Bags__c);
                if(data.Is_Bag_Scanned_By_Falcon__c == false){

                    if(data.Is_Scanned_by_Weight__c == false){

                        if(this.bagRecords.length>0){
                            //alert('2nd time scan : '+this.bagRecords);
                            let isBagAvailable = true;
                            for(let i=0;i<this.bagRecords.length;i++){
                                //alert('this.bagRecords[i].Name : '+this.bagRecords[i].Name);
                                //alert('data.Name : '+data.Name);
                                if(this.bagRecords[i].Name==data.Name){
                                    isBagAvailable = true;
                                    break;
                                } else {
                                    isBagAvailable= false;
                                }
                                
                            }

                            if(isBagAvailable){
                                this.showToast('Warning : ','This Bag is already scanned.','warning');
                                this.isLoad = false;
                                this.isAll = false;
                                this.scanBag = true;
                            } else {
                                this.isLoad = false;
                                this.isAll = true;
                                this.scanBag = true;
                                this.scannedBagData = data; 
            
                                //alert('shipment id on second scan '+data.Shipment__c);
                                //let value = this.shipmentWeightMap[data.Shipment__c];
                                //alert('weight id on second scan '+value);   
                                this.weightId = data.Shipment__r.Weight__c;           
            
                                //alert('this.weightId : ',this.weightId);         
                                this.shipId = data.Shipment__c;
                                //alert('this.shipId : ',this.shipId);
                                this.showToast('Success : ', 'Scanned bag successfully.','success');

                            }
                        } else {
                            //alert('1st time scan data '+JSON.stringify(data));
                            console.log('1st time scan data '+JSON.stringify(data));
                            //alert('1st time scan '+JSON.stringify(this.bagRecords));
                            console.log('1st time scan '+JSON.stringify(this.bagRecords));
                            this.isLoad = false;
                            this.isAll = true;
                            this.scanBag = true;
                            this.scannedBagData = data; 

                            //this.addToShipmentWeight(data.Shipment__c,data.Shipment__r.Weight__c);

                            //alert('shipment on 1st scan '+data.Shipment__r.Name);
                            console.log('shipment id on 1st scan '+data.Shipment__c);
                            //let value = this.shipmentWeightMap[data.Shipment__c];
                            //alert('weight id on 1st scan '+value); 
                            
                            this.weightId = data.Shipment__r.Weight__c;           
                            //alert('this.weightId in 1st scan: ',this.weightId);

                            this.shipId = data.Shipment__c;
                            //alert('this.shipId in 1st scan: ',this.shipId);
                            this.showToast('Success : ', 'Scanned bag successfully.','success');
                        }
                    }else{
                        this.isLoad = false;
                        this.isAll = false;
                        this.scanBag = true;
                        this.showToast('Error : ', 'This Secure Bag is already scanned.','error');
                    }
                }else{
                    this.isLoad = false;
                    this.isAll = false;
                    this.scanBag = true;
                    this.showToast('Error : ', 'This Secure Bag is already scanned.','error');
                }
                } else {
                    this.isLoad = false;
                    this.isAll = false;
                    this.scanBag = true;
                    this.showToast('Error : ','Invalid Scan: Please scan a Valid Secure Bag. This bag might already been delivered', 'error');
                }
            }).catch(error => {
                this.isLoad = false;
                this.isAll = false;
                this.scanBag = true;
                if (error) {
                    this.showToast('Error : ','Invalid Scan: Please scan a Valid Secure Bag. This bag might already been delivered', 'error');
                }
            }).finally(() => {
                this.isLoad = false;
    
            });
            
        }
    }

    
    fileUplaodChange(event) {
        this.isLoad = true;
        const file = event.target.files[0];
        let weightNumber = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeImage(file)
                    .then((resizedImage) => {
                        console.log('resizedImage : ',resizedImage);
                        console.log('weightNumber : ',weightNumber);
                        console.log('this.bagName : ',this.bagName);
                        this.uploadImage(resizedImage, weightNumber);
						//this.showToast('Success', 'Secure Bag Photo uplaod successfully','success');
                    })
                    .catch((error) => {
                        this.showToast('Error', 'Error resizing image.', 'error');
                    });
            };
            reader.readAsDataURL(file);
        } else {
            this.file = undefined;
        }
    }

    async uploadImage(resizedImage, weightNumber) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }
        await photoUpload({
                fileData: resizedImage,
                recId: weightNumber,
                fileName: this.bagName
            }).then((result) => {
                this.isLoad = false;
                if (result!=null) {
                    console.log('before this.isPhotoUpload = '+ this.isPhotoUpload +'this.checkPhotoUpload = '+this.checkPhotoUpload);
                    this.isPhotoUpload = true;
                    this.checkPhotoUpload = true;
                    console.log('after this.isPhotoUpload = '+ this.isPhotoUpload +'this.checkPhotoUpload = '+this.checkPhotoUpload);

                    //this.photoUploadOnweight = result.Name;
                    this.showToast('Success', 'Photo Uploaded Successfully ', 'success');
                } else {
					this.isLoad = false;
                    this.showToast('Error', 'Error in uploading Photo', 'error');
                }

            }).catch((error) => {
                this.isLoad = false;
                this.showToast('Alert', 'Error in uploading Photo', 'warning');
            });
            this.isLoad = false;

    }

    async resizeImage(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const maxWidth = 800;
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;

                    const context = canvas.getContext('2d');
                    context.drawImage(img, 0, 0, width, height);

                    context.font = '15px Arial';
                    context.fillStyle = 'rgba(255, 255, 255, 0.8)';
					context.fillText(`Username: ${this.username}`, 10, canvas.height - 60);
					context.fillText(`Datetime: ${this.currentDate}`, 10, canvas.height - 45);
                    context.fillText(`Latitude: ${this.latitude}`, 10, canvas.height - 30);
                    context.fillText(`Longitude: ${this.longitude}`, 10, canvas.height - 15);
                    

                    const resizedImage = canvas.toDataURL('image/jpeg', 0.7);
                    this.imageToSave = resizedImage;
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
        });
    }

    handleLengthChange(event){
        this.len = event.target.value;
        if (!this.isNumber(this.len)) {
            this.showToast('Error','Enter length in numbers only', 'error');
                
        } else {
            this.bagLength  = this.len;
        }
        
    }

    handleWidthChange(event){
        this.width = event.target.value;
        if (!this.isNumber(this.width)) {
            this.showToast('Error ','Enter width in numbers only', 'error');
                
        } else {
            this.bagWidth  = this.width;
        }
        
    }

    handleHeightChange(event){
        this.height = event.target.value;
        if (!this.isNumber(this.height)) {
            this.showToast('Error ','Enter height in numbers only', 'error');
                
        } else {
            this.bagHeight  = this.height;
        }
        
    }

    handleBVCGrossWeightChange(event){
        this.BVCGrossWeightManual = event.target.value;
        if (!this.isNumber(this.BVCGrossWeightManual)) {
            this.showToast('Error ','Enter BVC Gross Weight in numbers only','error');
                
        } else {
            this.BVCGrossWeightManualOnBag  = this.BVCGrossWeightManual;
        }
    }

    handleSave(){
        this.checkShipment = false;
        console.log('this.isPhotoUpload : '+this.isPhotoUpload );
        this.isLoad = true;
        const l = parseFloat(this.len);
        const w = parseFloat(this.width);
        const h = parseFloat(this.height);
        if (!isNaN(Number(l)) && !isNaN(Number(w)) && !isNaN(Number(h))) {
            this.volumetricWeight = ((l * w * h) / 5000)*1000;
			this.fillAllData = true;
        } else {
            //this.showToast('Error ',' Fill All Data.','error');
        }
       
        

        const values = Object.values(this.weightListSecBagMap);
        //alert('@@@@@ values dakjdhkahdkahdksahiak '+JSON.stringify(values));
        console.log('@@@@@ values dakjdhkahdkahdksahiak ',JSON.stringify(values));
        //alert('values '+values.length);
        if(values.length>0){
            for (let i = 0; i < values.length; i++) {
                let obj = new Object();
                obj = values[i];
                //alert(' @@@@@ obj '+JSON.stringify(obj));
                //alert(' @@@@@ obj ',JSON.stringify(obj));
                //alert('obj[0].Shipment__c :'+obj[0].Shipment__c);
                //alert('this.scannedBagData.Shipment__c : '+this.scannedBagData.Shipment__c);
                //alert('Number of scanned bag '+ obj[0].Number_of_Secure_Bags_Scanned__c+' for shipment '+obj[0].Shipment__r.Name);
			//	console.log('Number of scanned bag '+ obj[0].Number_of_Secure_Bags_Scanned__c+' for shipment '+obj[0].Shipment__r.Name);
                var oldShipment = JSON.stringify(obj[0].Shipment__c);
                var newShipment = JSON.stringify(this.scannedBagData.Shipment__c);
                //alert('oldShipment = '+oldShipment+' & newShipment = '+newShipment);
                if(oldShipment==newShipment){
                    //alert('this.checkShipment : ');
                    this.checkShipment = true;
                    console.log('this.checkShipment : ',this.checkShipment);
                    //alert('this.checkShipment : '+this.checkShipment);
                    break;
                }
                console.log('dadadf obj ',obj[0].Shipment__c);
                
              }

        }
        //console.log('bagId from js : '+this.secureBagID);
        //console.log('this.imageToSave : '+this.imageToSave);
        //alert('this.checkShipment : '+this.checkShipment);
        console.log('this.checkShipment dsfgdsfdcs '+this.checkShipment);
        const bvcGrossWeightManual = parseFloat(this.BVCGrossWeightManual);

        
        /*alert('JSON.stringify(this.scannedBagData.Shipment__r.Net_Weight__c) == '+JSON.stringify(this.scannedBagData.Shipment__r.Net_Weight__c));
        alert('bvcGrossWeightManual == '+bvcGrossWeightManual);
        alert('this.volumetricWeight == '+this.volumetricWeight);
        */
        
        if(this.isPhotoUpload && this.fillAllData && this.BVCGrossWeightManual != '' && this.BVCGrossWeightManual != null 
        && this.len !='' && this.len != null && this.width != '' && this.width != null 
        && this.height != '' && this.height != null && l >0 && w > 0 && h > 0 && bvcGrossWeightManual > 0 //&& this.netWeightValidationCheck
        ){
            //console.log('this.weightId ffvdsdsfh '+this.weightId);
            //alert('this.weightId in save : '+this.weightId);
            createUpdateRecord({
                //blobData:this.imageToSave,
                bagId: this.secureBagID,
                length : l,
                width : w,
                height : h,
                volumetricWeight : this.volumetricWeight,
                checkShipment : this.checkShipment,
                weightId : this.weightId,
                BVCGrossWeightManual: this.BVCGrossWeightManual
                
            }).then(data => {
                //alert('Data 1111111 : '+JSON.stringify(data));
                this.isAll = true;
                this.scanBag = true;
                
                //if (data) {
                    this.imageToSave = null;
                    //alert('Secure Bag Record : ',JSON.stringify(data.secureBagRec));
                    //alert('data : ',JSON.stringify(data));
                    this.addToMap(data.weightRec,data.secureBagRec);
                    //alert('data : '+JSON.stringify(data));                
                    //alert('data : '+JSON.stringify(data));                
                   // this.addToShipmentWeight(data.secureBagRec.Shipment__c,data.weightRec.Id);
                    console.log('Weight Record before adding data.weightRec: ' + JSON.stringify(data.weightRec));
                    //alert('Weight Record ',JSON.stringify(this.weightListSecBagMap));
                    //alert('csfaksjbaskbd '+JSON.stringify(this.weightListSecBagMap));
										
					this.weightRecords.push(data.weightRec);
                    console.log('this.weightRecords after adding data.weightRec: ' + JSON.stringify(this.weightRecords));

                    const lastWeightRecord = this.weightRecords[this.weightRecords.length - 1];
                    //alert('Number of bags on shipment : '+ this.numberOfBagsOnShipment );
                    //alert('Number of Bags Scanned : '+ lastWeightRecord.Number_of_Secure_Bags_Scanned__c);
                    this.numberOfScannedBags = lastWeightRecord.Number_of_Secure_Bags_Scanned__c;
                    //alert('Number of bags on shipment : '+ this.numberOfBagsOnShipment + 'Number of Bags Scanned : '+ this.numberOfScannedBags);
                    //alert('Final this.numberOfScannedBags '+this.numberOfScannedBags);
                    this.bagRecords.push(data.secureBagRec);
                    //alert('this.bagRecords : '+this.bagRecords);
                    
                    this.isLoad = false;
                    this.isAll = false;
                    this.checkPhotoUpload = false;
					this.isPhotoUpload = false;
					this.len = '';
					this.width = '';
					this.height = '';
					this.BVCGrossWeightManual = '';
                    
                    this.showToastForSuccess();

                    

                /*} else {
					this.checkPhotoUpload = false;
					this.isPhotoUpload = false;
                    this.showToast('Error ','Net Weight of '+ this.bagRecords.Shipment__r.Name +'.','error');

                } */               
               
                
            }).catch(error => {
                this.isLoad = false;
                this.isAll = true;
                this.scanBag = true;
                /*if (error) {
                    this.showToast('Error : ', 'Error in creating or updating records', 'error');
                }*/
                /*this.len = '';
                this.width = '';
                this.height = '';
                this.BVCGrossWeightManual = '';*/
                    
                //this.showToast('Error ',this.scannedBagData.Shipment__r.Name +' - Net Weight should not be greater than BVCGrossWeightManual or Volumetric Weight.','error');

                this.showToastForSuccess();
                
            }).finally(() => {
                this.isLoad = false;
    
            });

        } else {
            this.isLoad = false;
            this.showToast('Error : ', 'Please uplaod photo & Fill all values properly', 'Error');
        }
              
    }
    
    addToMap(key, value) {
        console.log('asdaskdaldh ',JSON.stringify(value));
        //alert('asdaskdaldh '+ JSON.stringify(value));
        if (key in this.weightListSecBagMap) {
            console.log('insode asdaskdaldh');
            
        //alert('insode asdaskdaldh');
            this.weightListSecBagMap[key].push(value);
        } else {
            console.log('insode asdaskdaldhlashfdashdoasdoashdohaso');
            //alert('insode asdaskdaldhlashfdashdoasdoashdohaso');
            this.weightListSecBagMap[key] = [value];
        }
      }

      addToShipmentWeight(key, value){
        //alert('to chdasdadasdaeck  '+value);
        if(value!=undefined){
        //alert('to check  '+value);
        this.shipmentWeightMap[key] = value;
        //alert('this.shipmentWeightMap '+JSON.stringify(this.shipmentWeightMap));
        } 
        
      }
		
		showToast(title, message, variant) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant,
        });
        this.dispatchEvent(evt);
    }

    isNumber(value) {
        return !isNaN(parseFloat(value)) && isFinite(value);
    }

    showToastForSuccess(){
        var toastMessage = 'Total Number of Bags on Shipment: ' + this.numberOfBagsOnShipment +'\n';
        toastMessage += 'Number of Bags Remaining to Scan: ' + this.numberOfScannedBags;

        const event = new ShowToastEvent({
            title: 'Success : ',
            message: toastMessage,
            variant: 'success',
            mode: 'dismissable' 
        });
        this.dispatchEvent(event);

        this.isLoad = false;
        this.scanBag = true;
        this.isAll = false;


    }

    /*
    handleChange(event){
        this.secureBagID = event.target.value;
        this.secureBagID = this.secureBagID.trim();
        console.log('this.secureBagID :'+this.secureBagID);
        if (this.secureBagID != null && this.secureBagID != '') {
            this.secureBagID = this.secureBagID.toUpperCase();
            this.fetchBagByID(this.secureBagID);
        }
    }
    */
    /*
    handleCheck(){
        this.showToastForSuccess();
    }
    */
}
import { LightningElement, api, track,wire } from 'lwc'; 
import getShips from "@salesforce/apex/Bulk_Pod_Helper.getShips";
import getDelivery from "@salesforce/apex/Bulk_Pod_Helper.getDelivery";
//import updateDel from "@salesforce/apex/Bulk_Pod_Helper.updateDel";
import podUpload from "@salesforce/apex/Bulk_Pod_Helper.podUpload";
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import {getBarcodeScanner} from 'lightning/mobileCapabilities';
import getUserInfo from '@salesforce/apex/Bulk_Pod_Helper.getUserInfo';
import { NavigationMixin } from 'lightning/navigation';

export default class Bulk_Pod extends LightningElement 
{
@track ships;
@track show=false;
@track delId='';
@track snno='';

@track snno1='';
@track isLoading = false;
@track isLoad = false;

@track username = '';
@track latitude;
@track longitude;


@wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }
// newly added from here
scanSB()
{
    console.log('SNN Starting');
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
    this.snnScanning();
}

snnScanning()
{
    console.log('SNN SCanning');
    if (this.barcodeScanner.isAvailable()) {
        // this.showGeneralMsg = false;
        this.barcodeScanner.beginCapture(this.scanningOptions).then((result) => {
            this.snno1 = result.value;
            console.log('Found SNNO :'+this.snno1);
            if (this.snno1 != null && this.snno1 != '') {
                console.log('Found SNNO :'+this.snno1);
                this.snno = this.snno1;
                this.getShipments();
                /*
                this.isLoading = true;
                this.isLoad = true;
                // this.fetchSecureBagByID(this.secureBagID); */
            }

           
            // this.shipmentView = true;

        }).catch((error) => {
            this.barcodeScanner.endCapture();
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Failed to scan barcode, try again",
                    variant: "information"
                })
            );
           // this.showToast('Information', 'Failed to scan barcode, try again', 'warning');
            /*
            this.isLoading = false;
            this.scanBag = true;
            this.shipmentView = true;
            */

        }).finally(() => {
            this.barcodeScanner.endCapture();
            /*
            this.isLoading = false;
            this.scanBag = false;
            this.shipmentView = true; */
        });

    } else {

        this.dispatchEvent(
            new ShowToastEvent({
                title: "Information",
                message: "Scanner not available or turned off",
                variant: "information"
            })
        );

       // this.showToast('Information', 'Scanner not available or turned off', 'information');
        /*
        this.isLoading = false;
        this.scanBag = false;
        this.shipmentView = true;
        */
    }
}


// newly added upto here


changesnno(event)
{
    this.snno = event.detail.value;
    console.log('Shipping Note Number is :'+this.snno);
    this.getShipments();
}

closeModal(event)    
{
   this.show=false; 
}
    
connectedCallback() 
{
    navigator.geolocation.getCurrentPosition(
        (position) => {
            this.latitude = position.coords.latitude;
            this.longitude = position.coords.longitude;
        },
        (error) => {
            console.error(error);
            // this.showToast('Error', 'Error getting location.', 'error');
        }
    );
    this.currentDate = new Date().toLocaleString();
    console.log('this.currentDate : ',this.currentDate);
    console.log('Inside connected Callback');
    this.getShipments();
}

handleRecordClick(event) {
    const recordId = event.currentTarget.dataset.recordId;
    // Now you have the recordId, you can perform actions based on it
    console.log('155 Clicked Record ID:', recordId);
    getDelivery({
        shipId : recordId
    }).then(result => {
        if (result) {
            console.log('Delivery :'+result); 
            this.show=true;
            this.delId= result;
            //this.deliveryName = result.Shipping_Note_Number__c;               
    }
    }).catch(error => {
        
        this.dispatchEvent(
            new ShowToastEvent({
                title: "Information",
                message: "No Delivery Found",
                variant: "information"
            })
        );           
    });

}
/*
handleUploadFinished(event) {
    console.log('Files Uploaded');
    this.show=false;    
        const uploadedFiles = event.detail.files;
        alert('No. of files uploaded : ' + uploadedFiles.length);        
        updateDel({ delid : this.delId }).then(result => {
            console.log('Updated');
        }).catch(error => {

        });
        
        setTimeout(() => {
            location.reload();
        }, 2000);

       // location.reload();
}
*/
getShipments()
{
    console.log('TESTING :'+this.snno);
  getShips({
    snno : this.snno
  }).then(result => {
            if (result) {
                console.log('Retrieved Shipment Id :'+result[0].Name);                              
                this.ships = result;
        }
        else{
            if(this.snno.length >= 7)
            {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Information",
                        message: "No Shipments Found for : "+this.snno,
                        variant: "error"
                    })
                );  
            }
          
        }
        }).catch(error => {
            
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "No Shipments Found",
                    variant: "information"
                })
            );           
        });
}

uploadPOD(event) {
    this.isLoading = true;
    this.isLoad = true;
    const file = event.target.files[0];
    let deliveryUpload = event.target.name;
    console.log('for checking deliveryUpload '+deliveryUpload);
    if (file) {
        this.file = file;
        const reader = new FileReader();
        reader.onloadend = () => {
            this.resizeImage(file)
                .then((resizedImage) => {
                    this.uploadImage(resizedImage, deliveryUpload);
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

async uploadImage(resizedImage, deliveryUpload) {
    console.log("256 ==============>");
    if (!resizedImage) {
        this.showToast('Error', 'Please select an image.', 'error');
        return;
    }
    //alert('new alert '+this.recordId);  
    await podUpload({
            fileData: resizedImage,
            deliveryUpload: deliveryUpload
        }).then((result) => {
            this.isLoading = false;
            this.show = false;
            this.isLoad = false;
            if (result) {
                //this.showToast('Success', 'POD Uploaded Successfully', 'success');
                this.showToast('Success', 'POD Uploaded Successfully for '+ result.Shipping_Note_Number__c, 'success');
                        
            } else {
                this.showToast('Error', 'Please upload POD', 'error');
                
            }

        }).catch((error) => {
            this.isLoading = false;
            this.isLoad = false;
            this.showToast('Alert', 'Error in uploading POD', 'warning');
            
        });
        this.isLoading = false;
        this.isLoad = false;
        
        setTimeout(() => {
            location.reload();
        }, 2000);
        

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
                resolve(resizedImage);
            };
        };
        reader.readAsDataURL(file);
    });
}

showToast(title, message, variant) {
    const evt = new ShowToastEvent({
        title: title,
        message: message,
        variant: variant,
    });
    this.dispatchEvent(evt);
}




}
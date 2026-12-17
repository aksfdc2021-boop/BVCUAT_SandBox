import { LightningElement, api, track } from 'lwc';
import {getBarcodeScanner} from 'lightning/mobileCapabilities';
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c';
import getShipmentRecord from "@salesforce/apex/TMS_ScanShippingNoteNumber.getShipmentRecord";

export default class TmsBarCodeScanner extends LightningElement {
    @api pickupid;
    @track barCodeData = ''; 
    @track barcodeScanner;
    @track scanningOptions;
    @track shippingNoteNumberManual = ''; 
    @track shipmentRecord;
    @track shipmentRecordId='';
    @track numberofbags = 0;
    @track shipNoteNumber = '';
    
    connectedCallback(){

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => { 
                SHIPMENT_TRACKING.Geocode__Latitude__s = position.coords.latitude;
                SHIPMENT_TRACKING.Geocode__Longitude__s = position.coords.longitude; 
            });
        }

        this.beginScanning();

    }

    beginScanning() {

        let pid = this.pickupid;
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
                
                if(this.barCodeData != '' && this.barCodeData != null) { 
                    
                    this.checkshipmentRecord(this.barCodeData,this.pickupid);
                    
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
                
                this.shippingNoteNumberManual = '';
               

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

            this.shippingNoteNumberManual = '';

        }  
    
    }

    handleShippingNoteNumberManualChange(event) {

        this.shippingNoteNumberManual = event.target.value; 
        let pid = this.pickupid;
        
        if(this.shippingNoteNumberManual != '' && this.shippingNoteNumberManual != null) { 
            this.barCodeData = this.shippingNoteNumberManual;
        
            this.checkshipmentRecord(this.shippingNoteNumberManual,this.pickupid);
            
        }

    }

    checkshipmentRecord(codeDatab, pickupId) {
        
            getShipmentRecord({
                shippingNoteNumber: codeDatab,
                pickupID: pickupId
            }).then(result => {
                if (result) {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: "Scanning Shipping Note Number Complete.",
                            variant: "Success"
                        })
                    );
                    this.shipNoteNumber = result.Name;
                    this.shippingNoteNumberManual = this.shipNoteNumber;
    
                    const event = new CustomEvent('sendSNN', {
                        detail: { data : this.shippingNoteNumberManual }
                    });
                    this.dispatchEvent(event);

                } else {
                    this.shippingNoteNumberManual = '';
                }
            }).catch(error => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Shipping Not Number Error",
                        message: "Please Scan / Enter a valid or available Shipping Note Number only.",
                        variant: "error"
                    })
                );
    
                this.shippingNoteNumberManual = '';
                
            });
        
        
    }
    

}
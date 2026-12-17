import { LightningElement, api, track, wire } from 'lwc';  
import { getBarcodeScanner } from 'lightning/mobileCapabilities'; 
import CheckHavePickup from "@salesforce/apex/shipment_Scanner_Helper.CheckHavePickup";
import shipmentRecordGet from "@salesforce/apex/shipment_Scanner_Helper.shipmentRecordGet";
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
import checkRecordAccess from "@salesforce/apex/shipment_Scanner_Helper.checkRecordAccess";

export default class Shipment_Scanner extends NavigationMixin(LightningElement) {
  @track barCodeData = '';
  @api pickupId = '';
  @track shipment;
  @track sb = false;
  @track addsbphoto = false;
  @track showShipment = false;
  @track recAccess = true;
  @track shipName;

  connectedCallback() {
    console.log('<=== Inside Connected Callback AB ====>');
    console.log('<=== Inside pickupId :' + this.pickupId);
    this.beginScanning();
  }

  get acceptedFormats() {
    return ['.pdf', '.png', '.jpg', '.jpeg', '.mp4', '.docs', '.xlxs'];
  }

  beginScanning() {
    console.log('<=== Inside Begin Scanning ====>');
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
    };

    if (this.barcodeScanner.isAvailable()) {
      this.barcodeScanner.beginCapture(this.scanningOptions).then((result) => {
        this.barCodeData = result.value;
        this.checkAlreadyScanned();
        // this.getShipmentRecord();
      }).catch((error) => {
        this.barcodeScanner.endCapture();
        this.dispatchEvent(
          new ShowToastEvent({
            title: "Information",
            message: "Failed to scan barcode, try again.",
            variant: "warning"
          })
        );

        this.isShippingNumberManual = true;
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

      this.isShippingNumberManual = true;
      this.shippingNoteNumberManual = '';

    }
  }

  checkAlreadyScanned() {
    CheckHavePickup({
      shippingNoteNumber: this.barCodeData
    }).then(result => {
      if (result.Pickup__c == null) {
        this.getShipmentRecord();
      } else {
        this.dispatchEvent(
          new ShowToastEvent({
            title: "error",
            message: "Shipment Already Linked With Pickup " + result.Pickup__r.Name,
            variant: "error"
          })
        );
      }
    }).catch(error => {

    });
  }

  getShipmentRecord() {
    shipmentRecordGet({
      shippingNoteNumber: this.barCodeData,
      pickupID: this.pickupId

    }).then(result => {
      if (result) {
        if (result.Tracking_Status__c == 'Picked Up' || result.RTO__c || result.Cancel_Shipment__c) {
          this.dispatchEvent(
            new ShowToastEvent({
              title: "Information",
              message: result.RTO__c || result.Cancel_Shipment__c ? "Shipment canceled or RTO." : "Shipment already in Pickup State.",
              variant: "error"
            })
          );
        } else {
          checkRecordAccess({
            recId: result.Id
          }).then(res => {
            this.recAccess = res;
          }).catch(error => {
            this.recAccess = res;
          });
          console.log('Got Shipment Id :' + result.Id);
          this.dispatchEvent(
            new ShowToastEvent({
              title: "Information",
              message: "Pickup " + result.Name + " Successfully Scanned.",
              variant: "success"
            })
          );
          this.shipment = result;
          this.showShipment = true;
          this.sb = result.Number_of_Secure_Bags__c != 0 ? true : false;
          this.addsbphoto = result.Number_of_Secure_Bags__c != 0 ? false : true;
        }
      } else {
        this.dispatchEvent(
          new ShowToastEvent({
            title: "Information",
            message: "Shipment Not Available for this Pickup.",
            variant: "error"
          })
        );
      }

    }).catch(error => {
      /*
      this.dispatchEvent(
        new ShowToastEvent({
          title: "Information",
          message: "Please scan a valid shipping note number.",
          variant: "error"
        })
      );
      */
    });
  }

  // navigate to Pickup Detail Page
  navigateToPickup() {
    if (this.shipment.Pickup__c != null) {
      this[NavigationMixin.Navigate]({
        type: 'standard__recordPage',
        attributes: {
          recordId: this.shipment.Pickup__c,
          objectApiName: 'Pickup__c',
          actionName: 'view'
        },
      });
    }
  }

  addSB() {
    this.showShipment = false;
    this.addsbphoto = true;
  }

  getvalue(event) {
    this.showShipment = event.detail.data;
  }
}
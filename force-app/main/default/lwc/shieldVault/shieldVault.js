import { LightningElement, api, track, wire } from 'lwc';
import { getBarcodeScanner } from 'lightning/mobileCapabilities';

import getPickupDetails from "@salesforce/apex/SheildVaultHelper.getPickupDetails";
import updatePickupStatusToCompleted from "@salesforce/apex/SheildVaultHelper.updatePickupStatusToCompleted";

import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';

// Added by Rafi Khan for Image Compressor
import getUserInfo from '@salesforce/apex/SheildVaultHelper.getUserInfo';
import photoUpload from '@salesforce/apex/SheildVaultHelper.photoUpload';

export default class ShieldVault extends NavigationMixin(LightningElement) {
  @api recordId;

  // tracked UI/state
  @track currentPickup;
  @track barCodeData = '';
  @track showShipment = false;
  @track showScanner = false; // controls showing Start/Stop UI
  @track showErrorMEssage = false;
  @track errorMessage;
  @track isLoad = false;

  // scanner
  barcodeScanner;
  scanningOptions;
  captureStarted = false;

  // user / geo / timestamp
  username;
  latitude;
  longitude;
  currentDate;

  // accept used for file input in HTML (we use capture="camera" there)
  acceptedFormats = 'image/*';

  @wire(getUserInfo)
  wiredUserInfo({ error, data }) {
    if (data) {
      this.username = data.Name;
    } else if (error) {
      console.error('getUserInfo error', error);
    }
  }

  connectedCallback() {
    console.log('Connected Callback -> recordId:', this.recordId);
    this.currentDate = new Date().toLocaleString();
    this.getPickupValue();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.latitude = position.coords.latitude;
          this.longitude = position.coords.longitude;
          console.log('geo:', this.latitude, this.longitude);
        },
        (err) => {
          console.warn('Geolocation error', err);
        }
      );
    }
  }

  /* ---------- Pickup retrieval ---------- */
  getPickupValue() {
    getPickupDetails({ pickId: this.recordId })
      .then((res) => {
        if (res) {
          this.currentPickup = res;
          // Do NOT auto-start scanning on load. Show scanner UI and let user start it.
          if (this.currentPickup.Shipment__c) {
            this.showScanner = true;
            this.showErrorMEssage = false;
            this.errorMessage = '';
          } else {
            this.displayError('Shipment not Found for this Pickup');
            this.showScanner = false;
          }
        } else {
          this.displayError('Shipment not Found for this Pickup');
          this.showScanner = false;
        }
      })
      .catch((err) => {
        console.error('getPickupDetails error', err);
        this.displayError('Shipment not Found for this Pickup');
        this.showScanner = false;
      });
  }

  reScan() {
    // Reset scanning state and re-fetch pickup
    this.showShipment = false;
    this.barCodeData = '';
    this.showErrorMEssage = false;
    this.errorMessage = '';
    this.getPickupValue();
  }

  /* ---------- Toast helper ---------- */
  showToast(title, message, variant = 'info') {
    this.dispatchEvent(
      new ShowToastEvent({
        title,
        message,
        variant
      })
    );
  }

  displayError(msg) {
    this.showErrorMEssage = true;
    this.errorMessage = msg;
    this.showToast('Error', msg, 'error');
  }

  /* ---------- Scanner controls (user-gesture required on iOS) ---------- */
  startScan() {
    // Reset previous values
    this.barCodeData = '';
    this.showShipment = false;
    this.showErrorMEssage = false;
    this.errorMessage = '';

    try {
      this.barcodeScanner = getBarcodeScanner();
    } catch (err) {
      console.error('getBarcodeScanner error', err);
      this.displayError('Scanner initialization failed.');
      return;
    }

    if (!this.barcodeScanner || !this.barcodeScanner.isAvailable()) {
      this.displayError('Scanner not available on this device. Use camera upload instead.');
      return;
    }

    // Define scanning options (explicit types or all available)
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

    // beginCapture must be called in response to a user gesture on iOS
    this.barcodeScanner
      .beginCapture(this.scanningOptions)
      .then((result) => {
        // result can be null if canceled
        if (result && result.value) {
          this.barCodeData = result.value;
          this.checkPickupShipment();
        } else {
          // user canceled or no value
          this.showToast('Warning', 'No barcode scanned. Try again.', 'warning');
          this.showErrorMEssage = true;
          this.errorMessage = 'No barcode scanned. Try again.';
        }
      })
      .catch((error) => {
        console.error('beginCapture error', error);
        this.showErrorMEssage = true;
        this.errorMessage = 'Failed to scan barcode, try again.';
        this.showToast('Warning', 'Failed to scan barcode, try again.', 'warning');
      })
      .finally(() => {
        // Attempt to end capture if started
        try {
          if (this.barcodeScanner) {
            this.barcodeScanner.endCapture();
          }
        } catch (e) {
          console.warn('endCapture finally error', e);
        }
        this.captureStarted = false;
      });

    // optimistic flag (some platforms start immediately)
    this.captureStarted = true;
  }

  stopScan() {
    if (this.barcodeScanner && this.captureStarted) {
      try {
        this.barcodeScanner.endCapture();
        this.captureStarted = false;
        this.showToast('Info', 'Scanner stopped.', 'info');
      } catch (err) {
        console.warn('stopScan error', err);
        this.showToast('Warning', 'Could not stop scanner cleanly.', 'warning');
      }
    } else {
      this.showToast('Info', 'Scanner is not active.', 'info');
    }
  }

  /* ---------- Check scanned value ---------- */
  checkPickupShipment() {
    const scanned = this.barCodeData;
    const expected = this.currentPickup && this.currentPickup.Shipment__r
      ? this.currentPickup.Shipment__r.Shipping_Note_Number__c
      : null;

    if (scanned && expected && scanned === expected) {
      this.showShipment = true;
      this.showErrorMEssage = false;
      this.errorMessage = '';
      this.showToast('Success', 'Shipment matched.', 'success');
    } else {
      this.showErrorMEssage = true;
      this.errorMessage = 'Scan Correct Shipment';
      this.showToast('Error', 'Scan Correct Shipment', 'error');
    }
  }

  /* ---------- File upload (image compression + upload) ---------- */
  handleUploadFinished(event) {
    this.isLoad = true;
    const file = event.target.files && event.target.files[0] ? event.target.files[0] : null;
    if (!file) {
      this.isLoad = false;
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      this.resizeImage(file)
        .then((resizedImage) => {
          return this.uploadImage(resizedImage, this.recordId);
        })
        .catch((error) => {
          console.error('resizeImage error', error);
          this.showToast('Error', 'Error resizing image.', 'error');
        })
        .finally(() => {
          this.isLoad = false;
        });
    };
    reader.readAsDataURL(file);
  }

  async uploadImage(resizedImage, recordId) {
    if (!resizedImage) {
      this.showToast('Error', 'Please select an image.', 'error');
      return;
    }

    try {
      const result = await photoUpload({
        fileData: resizedImage,
        recId: recordId
      });

      if (result != null) {
        this.showToast('Success', 'Photo Uploaded Successfully', 'success');
        this.navigatePage(recordId);
      } else {
        this.showToast('Error', 'Error in uploading Photo', 'error');
      }
    } catch (error) {
      console.error('photoUpload error', error);
      this.showToast('Warning', 'Error in uploading Photo', 'warning');
    } finally {
      this.isLoad = false;
    }
  }

  async resizeImage(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const maxWidth = 1000;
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

          const resizedImage = canvas.toDataURL('image/jpeg', 0.95);
          resolve(resizedImage);
        };

        img.onerror = (err) => {
          console.error('Image load error', err);
          resolve(null);
        };
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Navigation & status update ---------- */
  navigatePage(pickupId) {
    updatePickupStatusToCompleted({ pickId: pickupId })
      .then(() => {
        this[NavigationMixin.Navigate]({
          type: 'standard__recordPage',
          attributes: {
            objectApiName: 'Pickup__c',
            recordId: this.recordId,
            actionName: 'view'
          }
        });

        this.dispatchEvent(
          new ShowToastEvent({
            title: 'Success',
            message: 'Pickup status updated to Completed.',
            variant: 'success'
          })
        );
      })
      .catch((error) => {
        console.error('Status update failed', error);
        this.dispatchEvent(
          new ShowToastEvent({
            title: 'Error',
            message: 'Failed to update pickup status.',
            variant: 'error'
          })
        );
      });
  }
}
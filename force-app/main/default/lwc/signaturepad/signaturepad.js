import { LightningElement, api, track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import saveSignatureFile from '@salesforce/apex/TMS_DeliveryListView.saveSignatureFile';

export default class Signaturepad extends LightningElement {
    @api recordId;
    @api sbList;

    @track isLoading = false;

    canvas;
    ctx;
    isDrawing = false;
    isSaved = false;

   
    renderedCallback() {
        if (this.canvas) return;

        this.canvas = this.template.querySelector('canvas');
        this.ctx = this.canvas.getContext('2d');

       
        this.canvas.width = this.canvas.offsetWidth;
        this.canvas.height = 200;

        this.ctx.lineWidth = 2;
        this.ctx.lineCap = 'round';
        this.ctx.strokeStyle = '#000';
    }

    
    handleMouseDown(event) {
        this.startDrawing(event.offsetX, event.offsetY);
    }

    handleMouseMove(event) {
        if (!this.isDrawing) return;
        this.draw(event.offsetX, event.offsetY);
    }

    handleMouseUp() {
        this.stopDrawing();
    }

    
    handleTouchStart(event) {
        if (this.isSaved) return;
        event.preventDefault(); // 🔴 CRITICAL
        const touch = event.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        this.startDrawing(
            touch.clientX - rect.left,
            touch.clientY - rect.top
        );
    }

    handleTouchMove(event) {
        if (!this.isDrawing || this.isSaved) return;
        event.preventDefault();
        const touch = event.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        this.draw(
            touch.clientX - rect.left,
            touch.clientY - rect.top
        );
    }

    handleTouchEnd() {
        this.stopDrawing();
    }

    
    startDrawing(x, y) {
        if (this.isSaved) return;
        this.isDrawing = true;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y);
    }

    draw(x, y) {
        if (!this.isDrawing || this.isSaved) return;
        this.ctx.lineTo(x, y);
        this.ctx.stroke();
    }

    stopDrawing() {
        this.isDrawing = false;
    }

    clear() {
        if (this.isSaved) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

isCanvasBlank(canvas) {
    const context = canvas.getContext('2d');
    const pixelBuffer = new Uint32Array(
        context.getImageData(0, 0, canvas.width, canvas.height).data.buffer
    );
    return !pixelBuffer.some(color => color !== 0);
}
    
    saveSignature() {

            const canvas = this.template.querySelector('canvas');
            if (this.isCanvasBlank(canvas)) 
            {
                this.showToast('Error', 'Please provide a Signature before saving.', 'error');                
                return;
            }
            else
            {

                let selectedShipments = [];
                this.sbList.forEach(sb => {
                   // selectedShipments.push(sb.Shipment__c);
                    if (!selectedShipments.includes(sb.Shipment__c)) {
                            selectedShipments.push(sb.Shipment__c);
                        }

                });

                this.isLoading = true;

                const base64 = this.canvas
                    .toDataURL('image/png')
                    .replace('data:image/png;base64,', '');

                saveSignatureFile({
                    shipList: selectedShipments,
                    base64Data: base64
                })
                    .then(res => {
                        this.isLoading = false;
                        if (res === 'success') {
                            this.isSaved = true;
                            this.dispatchEvent(
                                    new CustomEvent('desigresult', {
                                        detail: this.isSaved
                                        })
                                );
                            this.showToast('Success', 'Signature saved successfully', 'success');
                        } else {
                            this.showToast('Error', res, 'error');
                        }
                    })
                    .catch(err => {
                        this.isLoading = false;
                        this.showToast('Error', JSON.stringify(err), 'error');
                    });
            }
    }

    showToast(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({
                title,
                message,
                variant
            })
        );
    }
}
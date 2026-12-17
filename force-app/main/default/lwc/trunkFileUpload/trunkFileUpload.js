import { LightningElement, track } from 'lwc';
import searchTrunks from '@salesforce/apex/TrunkController.searchTrunks';
import updateTrunk from '@salesforce/apex/TrunkController.updateTrunk';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class TrunkLookup extends LightningElement {

    @track searchKey = '';
    @track trunks = [];
    @track selectedTrunkId;
    @track selectedTrunkName;
    @track weight;
    @track uploadedFileIds = [];

    handleSearch(event) {
        this.searchKey = event.target.value;

        if (this.searchKey.length < 2) {
            this.trunks = [];
            return;
        }

        searchTrunks({ searchKey: this.searchKey })
            .then(result => {
                this.trunks = result;
            })
            .catch(error => {
                console.error(error);
            });
    }

    selectTrunk(event) {
        this.selectedTrunkId = event.currentTarget.dataset.id;
        this.selectedTrunkName = event.currentTarget.dataset.name;

        this.trunks = [];
        this.weight = null;
        this.uploadedFileIds = [];
    }

    handleWeight(event) {
        this.weight = event.target.value;
    }

    handleUploadFinished(event) {
        this.uploadedFileIds = event.detail.files.map(file => file.documentId);
    }

    handleSave() {
        updateTrunk({
            trunkId: this.selectedTrunkId,
            weight: this.weight,
            fileIds: this.uploadedFileIds
        })
        .then(() => {
            this.showToast('Success', 'Trunk updated & locked', 'success');
            this.resetForm();
        })
        .catch(error => {
            this.showToast('Error', error.body.message, 'error');
        });
    }

    get isSaveDisabled() {
        return !this.selectedTrunkId || !this.weight || this.uploadedFileIds.length === 0;
    }

    resetForm() {
        this.selectedTrunkId = null;
        this.selectedTrunkName = null;
        this.weight = null;
        this.uploadedFileIds = [];
        this.searchKey = '';
        this.trunks = [];
    }

    showToast(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({ title, message, variant })
        );
    }
}
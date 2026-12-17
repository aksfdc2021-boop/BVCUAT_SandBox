import { LightningElement, track, api, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';

import getUserInfo from '@salesforce/apex/TrunksController.getUserInfo';
import fetchAllTrunksData from '@salesforce/apex/TrunksController.fetchAllTrunksData';
import updateTrunkRecord from '@salesforce/apex/TrunksController.updateTrunkRecord';
import fetchTrunksWithAWB from '@salesforce/apex/TrunksController.fetchTrunksWithAWB';
import saveTrunkPhoto from '@salesforce/apex/TrunksController.saveTrunkPhoto';
import saveAllTrunkWeights from '@salesforce/apex/TrunksController.saveAllTrunkWeights';
import saveTrunkTearWeightPhoto from '@salesforce/apex/TrunksController.saveTrunkTearWeightPhoto';
import saveAWBTrunkTearWeightPhoto from '@salesforce/apex/TrunksController.saveAWBTrunkTearWeightPhoto';

export default class TrunkWeight extends LightningElement {

    @track selectedOption;
    @track showNextScreen = false;
    @track truckScreen = false;
    @track awbNumberScreen = false;
    @track mainScreen = true;
    @track isTrunkRelatedData = false;
    @track trunkArray = [];
    @track selectedRecord1 = {};
    @track weight = '';
    tearWeight = '';
    @track imageToSave = '';
    @track isPhotoUpload = false;
    @track isLoad = false;
    @track AWBNumberManual = '';
    @track AWBDetailsScreen = false;
    @track trunkArrayWithAWB = [];
    @track awbPhotoUploadedOnTrunk = '';
    @track trunksWeight = '';
    @track totalAWBWeight = [];
    @track sumOfWeights = '';
    @track finalTrunkArrayWithWeights = [];
    @track isAllPhotosUploaded = true;
    @track isAirlineTrunkOrOST = false;
    orversizeBagTearWeight = '';
    bvcTrunkTearWeight = '';
    tearWeightToPass = '';

    @track username = '';
    @track latitude;
	@track longitude;

    @track options = [
        { label: 'Finalised Packages', value: 'trunk' },
        { label: 'AWB Number', value: 'awbNumber' }
    ];

    @wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }

    connectedCallback() {
        this.fetchTrunkData();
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

    }

    handleOptionSelect(event) {
        this.selectedOption = event.detail.value;
    }

    handleShowNextScreen() {

        if (this.selectedOption != '' && this.selectedOption != null) {
            if (this.selectedOption == 'trunk') {
                this.mainScreen = false;
                this.showNextScreen = true;
                this.truckScreen = true;

            }
            if (this.selectedOption == 'awbNumber') {
                this.mainScreen = false;
                this.truckScreen = false;
                this.showNextScreen = true;
                this.awbNumberScreen = true;
            }

        } else {
            this.showToast('Error ', 'Select either Trunk or AWB Number option to proceed', 'error');
        }

    }

    fetchTrunkData() {
        fetchAllTrunksData({

        }).then((result) => {
            this.trunkArray = result;
            console.log('Trunks data ' + JSON.stringify(this.trunkArray));
            console.log('Trunk size ' + this.trunkArray.length);

        }).catch((error) => {
            console.log('Error in fetching trunks data');
        })
    }


    lookupData(event) {
        this.selectedRecord1 = event.detail.selectedRecord;
        console.log('lookup data this.selectedRecord1 : ', JSON.stringify(this.selectedRecord1));
        if (this.selectedRecord1 != undefined) {
            if (this.selectedRecord1.RecordType.Name == 'Airline Trunks') {
                this.isTrunkRelatedData = true;
                this.isAirlineTrunkOrOST = true;
                this.selectedRecord1.isTypeCheck = false;
                this.selectedRecord1.isFileCheck = false;
            } else {
                this.isTrunkRelatedData = true;
                this.selectedRecord1.isTypeCheck = true;
                this.selectedRecord1.isFileCheck = true;
            }

        } else {
            this.selectedRecord1 = {};
            this.trunkScreen = true;
            this.isTrunkRelatedData = false;
            this.isAirlineTrunkOrOST = false;
            this.selectedRecord1.isTypeCheck = false;
            this.selectedRecord1.isFileCheck = false;
        }



    }

    handleWeightChange(event) {
        this.tmpWeight = event.target.value;

        if (!this.isNumber(this.tmpWeight)) {
            this.showToast('Error ', 'Enter Numbers Only', 'error');

        } else {
            this.weight = this.tmpWeight;
        }

    }

    handleTearWeightChange(event) {
        this.tmpTearWeight = event.target.value;

        if (!this.isNumber(this.tmpTearWeight)) {
            this.showToast('Error ', 'Enter Numbers Only', 'error');

        } else {
            this.tearWeight = this.tmpTearWeight;
        }


    }


    trunkFileUplaodChange(event) {
        this.isLoad = true;
        const file = event.target.files[0];
        let trunkName = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeImage(file)
                    .then((resizedImage) => {
                        this.uploadTrunkTearWeightImage(resizedImage, trunkName);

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


    async uploadTrunkTearWeightImage(resizedImage, trunkName) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }

        await saveTrunkTearWeightPhoto({
            fileData: resizedImage,
            trunkName: trunkName
        }).then((result) => {
            this.isLoad = false;
            if (result) {

                this.showToast('Success ', 'Photo Uploaded Successfully', 'success');

            } else {

                this.showToast('Error', 'Photo Not Uploaded.', 'error');

            }
        }).catch((error) => {
            this.showToast('Alert', 'Error in uploading Secure Bag Photo', 'alert');
        }).finally(() => {
            this.isLoad = false;
        });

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
                        this.isLoad = false;
                        this.showToast('Success', ' Photo uplaod successfully', 'success');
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

    handleSave() {
        console.log('this.imageToSave : ' + this.imageToSave);

        const tWeight = parseFloat(this.weight);
        if (!isNaN(Number(tWeight))) {
            this.trunkWeight = tWeight;
        }

        let trunkTearWeightToSet = 0.0;

        switch (this.selectedRecord1.RecordType.Name) {
                case 'BVC Trunks':
                    trunkTearWeightToSet = parseFloat(this.selectedRecord1.Trunk_name__r.Trunk_Tear_Weight__c);
                    break;
                case 'Airline Trunks':
                
                    trunkTearWeightToSet = parseFloat(this.tearWeight);
                    break;
                case 'Oversize Bags':
                case 'CPMT':
                    trunkTearWeightToSet = 0.0;
                    break;
                default:
                    console.log('Check RecordType');
                    break;
            }

            console.log('Trunk Tear Weight to Set: ', trunkTearWeightToSet);



        if (this.imageToSave && this.trunkWeight) {
            this.isLoad = true;
            console.log('this.selectedRecord1.Id ' + this.selectedRecord1.Id);
            console.log('this.this.trunkWeight ' + this.trunkWeight);
            console.log('this.tearWeightToPass : ' + this.tearWeightToPass);
            console.log('this.imageToSave ' + this.imageToSave);
            if(trunkTearWeightToSet == 0.0){
                updateTrunkRecord({
                blobData: this.imageToSave,
                weight: this.trunkWeight,
                tearWeight: trunkTearWeightToSet,
                trunkId: this.selectedRecord1.Id

            }).then(data => {
                this.isLoad = false;
                this.mainScreen = false;
                this.showNextScreen = false;
                this.trunkScreen = false;
                this.isTrunkRelatedData = false;
                if (data) {
                    this.imageToSave = null;
                    this.isLoad = false;
                    this.showToast('Success : ', 'Airline Package Record Updated Sucessfully.', 'success');
                    this.mainScreen = true;
                    this.showNextScreen = false;
                    this.trunkScreen = false;
                    this.isTrunkRelatedData = false;


                } else {
                    this.showToast('Alert ', 'Airline Package record updation failed.', 'alert');

                }


            }).catch(error => {
                this.isLoad = false;
                this.trunkScreen = true;
                this.isTrunkRelatedData = false;
                if (error) {
                    this.showToast('Error : ', 'Error in updating records', 'error');
                }
            }).finally(() => {
                this.isLoad = false;

            });
            

            } else if (this.trunkWeight > trunkTearWeightToSet){
                   
                
                updateTrunkRecord({
                    blobData: this.imageToSave,
                    weight: this.trunkWeight,
                    tearWeight: trunkTearWeightToSet,
                    trunkId: this.selectedRecord1.Id

                }).then(data => {
                    this.isLoad = false;
                    this.mainScreen = false;
                    this.showNextScreen = false;
                    this.trunkScreen = false;
                    this.isTrunkRelatedData = false;
                    if (data) {
                        this.imageToSave = null;
                        this.isLoad = false;
                        this.showToast('Success : ', 'Airline Package Record Updated Sucessfully.', 'success');
                        this.mainScreen = true;
                        this.showNextScreen = false;
                        this.trunkScreen = false;
                        this.isTrunkRelatedData = false;


                    } else {
                        this.showToast('Alert ', 'Airline Package record updation failed.', 'alert');

                    }


                }).catch(error => {
                    this.isLoad = false;
                    this.trunkScreen = true;
                    this.isTrunkRelatedData = false;
                    if (error) {
                        this.showToast('Error : ', 'Error in updating records', 'error');
                    }
                }).finally(() => {
                    this.isLoad = false;

                });


            } else {
                this.isLoad = false;
                this.showToast('Error : ', 'Trunk Weight should Not be less than Trunk Tear Weight', 'error');

            }
            

        } else {
            this.isLoad = false;
            this.showToast('Error : ', 'Please uplaod photo and also enter Weight', 'Error');
        }

    }

    handleAWBNumberManualChange(event) {
        this.AWBNumberManual = event.target.value;
        this.trunkArrayWithAWB = [];
        this.isLoad = true;
        console.log('#### this.AWBNumberManual ' + this.AWBNumberManual);
        if (this.AWBNumberManual != '' && this.AWBNumberManual != null) {
            this.checkAllAWBNumberData(this.AWBNumberManual);

        } else {
            this.isLoad = false;
            this.AWBDetailsScreen = false;
        }
    }

    checkAllAWBNumberData(AWBNumber) {

        fetchTrunksWithAWB({
            awbNumber: AWBNumber
        }).then(data => {
            this.trunkArrayWithAWB = data;
            console.log('Data ' + JSON.stringify(data));
            console.log('this.trunkArrayWithAWB ' + JSON.stringify(this.trunkArrayWithAWB));
            console.log('for checking this.trunkArrayWithAWB.length ' + this.trunkArrayWithAWB.length);
            if (this.trunkArrayWithAWB.length > 0) {
                this.AWBDetailsScreen = true;
                this.isLoad = false;
                for (let i = 0; i < this.trunkArrayWithAWB.length; i++) {
                    if (this.trunkArrayWithAWB[i].RecordType.Name == 'Airline Trunks') {
                        this.trunkArrayWithAWB[i].checkForTearWeight = false;
                        this.trunkArrayWithAWB[i].isUploadTearWeightPhoto = false;
                    } else {
                        this.trunkArrayWithAWB[i].checkForTearWeight = true;
                        this.trunkArrayWithAWB[i].isUploadTearWeightPhoto = true;
                    }
                }
            } else {
                this.showToast('Error ', ' Please enter valid AWB Number.', 'error');
            }

        }).catch(error => {
            this.showToast('Error ', ' Please enter valid AWB Number.', 'error');
            this.isLoad = false;
        }).finally(() => {
            this.isLoad = false;
        })

    }


    showToast(title, message, variant) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant,
        });
        this.dispatchEvent(evt);
    }

    uploadTearWeightPhoto(event) {
        this.isLoad = true;
        const file = event.target.files[0];
        let trunkName = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeTrunkImage(file)
                    .then((resizedImage) => {
                        this.uploadAWBTrunkTearWeightImage(resizedImage, trunkName);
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

    async uploadAWBTrunkTearWeightImage(resizedImage, trunkName) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }

        await saveAWBTrunkTearWeightPhoto({
            fileData: resizedImage,
            trunkName: trunkName
        }).then((result) => {
            this.isLoad = false;
            if (result) {
                this.tearWeightPhotoUploadedOnTrunk = result.Name;
                for (let i = 0; i < this.trunkArrayWithAWB.length; i++) {
                    if (this.trunkArrayWithAWB[i].Name == result.Name) {
                        this.trunkArrayWithAWB[i].isUploadTearWeightPhoto = true;

                    } else {

                    }
                }

                this.showToast('Success ', 'Photo Uploaded Successfully', 'success');

            } else {

                this.showToast('Error', 'Photo Not Uploaded.', 'error');

            }
        }).catch((error) => {
            this.showToast('Alert', 'Error in uploading Secure Bag Photo', 'alert');
        }).finally(() => {
            this.isLoad = false;
        });

    }

    async resizeTrunkImage(file) {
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

    uploadTrunkPhoto(event) {
        this.isLoad = true;
        const file = event.target.files[0];
        let trunkName = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeTrunkImage(file)
                    .then((resizedImage) => {
                        this.uploadTrunkImage(resizedImage, trunkName);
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

    async uploadTrunkImage(resizedImage, trunkName) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }

        await saveTrunkPhoto({
            fileData: resizedImage,
            trunkName: trunkName
        }).then((result) => {
            this.isLoad = false;
            if (result) {
                this.awbPhotoUploadedOnTrunk = result.Name;
                for (let i = 0; i < this.trunkArrayWithAWB.length; i++) {
                    if (this.trunkArrayWithAWB[i].Name == result.Name) {
                        this.trunkArrayWithAWB[i].checkForBtn = true;

                    } else {

                    }
                }

                this.showToast('Success ', 'Photo Uploaded Successfully', 'success');

            } else {

                this.showToast('Error', 'Photo Not Uploaded.', 'error');

            }
        }).catch((error) => {
            this.showToast('Alert', 'Error in uploading Secure Bag Photo', 'alert');
        }).finally(() => {
            this.isLoad = false;
        });

    }

    async resizeTrunkImage(file) {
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

    handleTrunkWeight(event) {
        this.weightForTrunkName = event.target.name;
        this.trunksWeight = event.target.value;
        if (!this.isNumber(this.trunksWeight)) {
            this.showToast('Error ', 'Enter Numbers Only', 'error');

        } else {
            const trunkWeight = parseFloat(this.trunksWeight);
            console.log('this.weightForTrunkName ' + JSON.stringify(this.weightForTrunkName));
            console.log('this.trunksWeight ' + trunkWeight);

            if (!(isNaN(Number(trunkWeight)))) {
                this.alltrunksInAWBWeight(trunkWeight, this.weightForTrunkName, 'weight');

            }
        }
    }

    handleAWBTearWeight(event) {
        this.trunkTearWeightName = event.target.name;
        this.trunkTearWeight = event.target.value;
        if (!this.isNumber(this.trunkTearWeight)) {
            this.showToast('Error ', 'Enter Numbers Only', 'error');

        } else {
            this.tearWeightToPass = this.trunkTearWeight;
           
            this.alltrunksInAWBWeight(this.tearWeightToPass, this.trunkTearWeightName, 'tearWeight');

        }
    }

    isNumber(value) {
        return !isNaN(parseFloat(value)) && isFinite(value);
    }

    alltrunksInAWBWeight(trunkWeight, weightForTrunkName, flagWeigth) {
              
        if (flagWeigth == 'weight') {
            const updatedTrunkArray = [...this.trunkArrayWithAWB];
            const changedIndex = updatedTrunkArray.findIndex(item => item.Name === weightForTrunkName.Name);
            console.log('updatedTrunkArray[changedIndex].RecordType.Name : ', updatedTrunkArray[changedIndex].RecordType.Name);

            updatedTrunkArray[changedIndex].Weight = trunkWeight;            
            this.trunkArrayWithAWB = updatedTrunkArray;
        }

        if (flagWeigth == 'tearWeight') {
            console.log('Tear weigth');
            const updatedTrunkArray = [...this.trunkArrayWithAWB];
            const changedIndex = updatedTrunkArray.findIndex(item => item.Name === weightForTrunkName.Name);
            let trunkTearWeightToSet = 0.0;

            switch (updatedTrunkArray[changedIndex].RecordType.Name) {
                case 'BVC Trunks':
                    trunkTearWeightToSet = parseFloat(updatedTrunkArray[changedIndex].Trunk_name__r.Trunk_Tear_Weight__c);
                    break;
                case 'Airline Trunks':
                
                    trunkTearWeightToSet = parseFloat(trunkWeight);
                    break;
                case 'Oversize Bags':
                case 'CPMT':
                    trunkTearWeightToSet = 0.0;
                    break;
                default:
                    console.log('Check RecordType');
                    break;
            }

            console.log('Trunk Tear Weight to Set: ', trunkTearWeightToSet);

            updatedTrunkArray[changedIndex].TrunkTearWeight = trunkTearWeightToSet;
            this.trunkArrayWithAWB = updatedTrunkArray;

        }

    }

    initializeTearWeight() {
        this.trunkArrayWithAWB.forEach(item => {
            if (item.RecordType.Name === 'BVC Trunks' || item.RecordType.Name === 'Oversize Bags' || item.RecordType.Name === 'CPMT') {

                item.TrunkTearWeight = item.RecordType.Name === 'BVC Trunks' ? parseFloat(item.Trunk_name__r.Trunk_Tear_Weight__c) : 0.0;
            }
        });
    }

    handleSaveWithAWB() {
        this.isLoad = true;

        this.initializeTearWeight();

        const allWeightsFilled = this.trunkArrayWithAWB.every(item => item.Weight !== '' && !isNaN(parseFloat(item.Weight)));

        const allRecordsChecked = this.trunkArrayWithAWB.every(record => record.checkForBtn);
        console.log('allRecordsChecked ' + allRecordsChecked);

        if (allWeightsFilled && allRecordsChecked) {
            this.calculateSumOfWeights();
            const trunkListToUpdate = this.trunkArrayWithAWB.map(item => ({
                Id: item.Id,
                Weight: parseFloat(item.Weight),
                TrunkTearWeight: parseFloat(item.TrunkTearWeight)
            }));


            const invalidItems = trunkListToUpdate.filter(item => item.TrunkTearWeight !== 0.0 && item.TrunkTearWeight >  item.Weight);

            if (invalidItems.length > 0) {
                this.isLoad = false;
                this.showToast('Error : ', 'Trunk Weight should not be less than Trunk Tear Weight', 'error');
            } else {
                console.log('trunkListToUpdate:', JSON.stringify(trunkListToUpdate));
                saveAllTrunkWeights({
                    sumOfWeights: this.sumOfWeights,
                    trunkName: this.weightForTrunkName,
                    trunkList: trunkListToUpdate
                }).then(result => {
                    this.isLoad = false;
                    console.log('result data ' + JSON.stringify(result));
                    let lineHaulTrackingRecord = JSON.stringify(result.Name);
                    console.log('lineHaulTrackingRecord.Linehaul_Tracking__c ' + lineHaulTrackingRecord);
                    this.showToast('Success ', ' All Airline Packages Weight Saved Successfully on Corresponding Airline Package and total Airline Packages weight saved on ' + lineHaulTrackingRecord, 'success');
                    window.location.reload();
                }).catch(error => {
                    this.isLoad = false;

                    this.showToast('Error ', 'Please fill Tear Weight - Kgs and also Upload Tear Weight Photo', 'error');
                }).finally(() => {
                    this.isLoad = false;
                });
            }

        } else {
            this.isLoad = false;
            this.showToast('Error ', ' Please fill in all weights and upload all photos before saving.', 'error');

        }
    }

    calculateSumOfWeights() {
        this.sumOfWeights = this.trunkArrayWithAWB.reduce((sum, item) => {
            const weight = parseFloat(item.Weight);
            return isNaN(weight) ? sum : sum + weight;
        }, 0);

        console.log('Sum of weights:' + this.sumOfWeights);
    }

}
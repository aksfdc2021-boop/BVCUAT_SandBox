/*
 * Class Name      : ShipmentExceptionController
 * Author          : rafi.khan@bvclogistics.com
 * Created Date    : Feb 25, 2026
 * Description     : This class implements Shipment Lost and Exception Module.
 */
public with sharing class ShipmentExceptionController {

    @AuraEnabled(cacheable=true)
    public static ShipmentWrapper fetchShipmentData(String shippingNoteNumber) {

        if(String.isBlank(shippingNoteNumber)){
            throw new AuraHandledException('Shipping Note Number is required.');
        }

        List<Shipment__c> shipmentList = [SELECT Id, Name, Shipping_Note_Number__c, Shipment_Date__c, Origin_Address_Name__r.Name, Destination_Address_Name__r.Name, Shipper_Name_TMS__r.Name, Consignee_Name_TMS__r.Name, Cargo_Type__c, Customer_Product_Category__c, BVC_Product_Name__c, Customer__r.Name, Origin_Address_City__c, Destination_Address_City__c, Number_of_Secure_Bags__c, Product_Description__c FROM Shipment__c WHERE Shipping_Note_Number__c = :shippingNoteNumber LIMIT 1];

		if(shipmentList.isEmpty()){
			throw new AuraHandledException('No Shipment found for this Shipping Note Number.');
		}

		Shipment__c shipment = shipmentList[0];
        System.debug('SHipment == '+shipment);
		// fetching secure bags of selected shipment 
		List<Secure_Bag__c> bagList = [SELECT Id, Name, Seal_Id__c, Seal_Id__r.Name, Secure_Packaging_Identifier__c FROM Secure_Bag__c WHERE Shipment__c = :shipment.Id];
        System.debug('bagList == '+bagList);
        if(bagList.isEmpty()){
			throw new AuraHandledException('No Bags found for this Shipping Note Number.');
		}

        // fetching exception if already already exists
        List<Shipment_Exception__c> existingShipExceptionList = [SELECT Id, Shipping_Note_Number__c, Raised_By_Channel__c, Raised_By__c, Detected_Stage__c, Observation_Time__c, Customer_Visible_Remarks__c, Internal_Remarks__c, Shipment__c, Status__c, Detected_Location__c, Recovered_Reason__c FROM Shipment_Exception__c WHERE Shipment__c = :shipment.Id LIMIT 1];

        List<Shipment_Exception_Bag_Detail__c> shipmentExcepotionBagDetailsList = new List<Shipment_Exception_Bag_Detail__c>();

        if(!existingShipExceptionList.isEmpty()){
            shipmentExcepotionBagDetailsList = [Select Id,Secure_Bag__c, Shipment_Exception__c, Expected_Seal_No__c, Actual_Seal_No__c, Issue_Type__c, Bag_Remarks__c From Shipment_Exception_Bag_Detail__c WHERE Shipment_Exception__c = :existingShipExceptionList[0].Id];
        }

        ShipmentWrapper wrapper = new ShipmentWrapper();
        
        wrapper.shipment = shipment;
		wrapper.bags = bagList;
		wrapper.bagDetails = shipmentExcepotionBagDetailsList;
        
        if(!existingShipExceptionList.isEmpty()){
            wrapper.existingException = existingShipExceptionList[0];
        }
		
        return wrapper;
        
    }


    //to upload Secure Bag
    @AuraEnabled
    public static Secure_Bag__c saveSecureBagPhoto(String fileData, String secBagName){
            
        List<ContentDocumentLink> contentDocumentList = new List<ContentDocumentLink>();
        
        Secure_Bag__c sbData =[Select Id, Name, Shipment__c From Secure_Bag__c Where Name =: secBagName];
        
        try{
            if (fileData.startsWith('data:image/jpeg;base64,')) {
                fileData = fileData.substring('data:image/jpeg;base64,'.length());
            }
            
            ContentVersion cVersion = new ContentVersion();
            Id conDocId;
            
            cVersion.PathOnClient = 'SecureBagPhoto.png'; 
            cVersion.Title = sbData.Name+' Exception.png'; 
            cVersion.VersionData = EncodingUtil.base64Decode(fileData); 
            Insert cVersion;
            
            if(cVersion.Id != null){
                conDocId = [SELECT ContentDocumentId FROM ContentVersion WHERE Id =:cVersion.Id].ContentDocumentId;
            }
            
            ContentDocumentLink conDocLinkObj = new ContentDocumentLink();
            conDocLinkObj.ContentDocumentId = conDocId;
            conDocLinkObj.LinkedEntityId = sbData.Id;
            conDocLinkObj.ShareType = 'V';
            conDocLinkObj.Visibility = 'AllUsers';
            contentDocumentList.add(conDocLinkObj);
            
             if(contentDocumentList.size() > 0){
                Upsert contentDocumentList;
             }
            
            
        }catch(Exception ex){
            System.debug('Error occure Line Number '+ex.getLineNumber());
            System.debug('Error occure Message '+ex.getMessage());
        }
        if(!test.isRunningTest()){
            return sbData;
        }else{
            return null;
        }
        
    }


    @AuraEnabled
    public static Id saveException(String dtoJson){
        Boolean isNewException = false;

        System.debug('Inside saveException');

        ShipmentExceptionDTO dto = (ShipmentExceptionDTO) JSON.deserialize(dtoJson, ShipmentExceptionDTO.class);
        System.debug('After Deserialize dto = ' + dto);
    
	    if(dto == null){
            throw new AuraHandledException('Invalid data received.');
        }
        
        if(dto.shipmentId == null){
            throw new AuraHandledException('Shipment Id is required.');
        }

        if(String.isBlank(dto.customerRemarks)){
            throw new AuraHandledException('Customer Visible Remarks is mandatory.');
        }

        if(dto.observationTime == null){
            throw new AuraHandledException('Observation Time is required.');
        }

        Boolean hasIssue = false;

        for(BagDTO bag : dto.bags){
            if(bag.issueType != null && bag.issueType != 'No Issue'){
                hasIssue = true;
                
                if( (bag.issueType == 'Seal Broken' || bag.issueType == 'Seal Mismatch') && String.isBlank(bag.actualSeal) ){
                    throw new AuraHandledException('Actual Seal No is mandatory for Seal issues.');
                }
            }
        }

        if(!hasIssue){
            throw new AuraHandledException('At least one bag must have an issue selected.');
        }

        Shipment_Exception__c parent;
        
        // Update Existing Exception
        if(dto.exceptionId != null){

            parent = [SELECT Id, Raised_By_Channel__c, Status__c FROM Shipment_Exception__c WHERE Id = :dto.exceptionId LIMIT 1];

        } 
        // Create New Exception
        else {

            List<Shipment_Exception__c> existingShipmentExceptionList = [SELECT Id FROM Shipment_Exception__c WHERE Shipment__c = :dto.shipmentId LIMIT 1];
			
            if(!existingShipmentExceptionList.isEmpty()){
                parent = existingShipmentExceptionList[0];
            } else {
                parent = new Shipment_Exception__c();
                parent.Shipment__c = dto.shipmentId;
                isNewException = true;
                
            }
        }
		
        parent.Customer_Visible_Remarks__c = dto.customerRemarks;
        parent.Shipping_Note_Number__c = dto.shippingNoteNumber;
        parent.Internal_Remarks__c = dto.internalRemarks;
        parent.Detected_Stage__c = dto.detectedStage;
        parent.Detected_Location__c = dto.detectedLocation;
        parent.Observation_Time__c = dto.observationTime;
        
        String oldChannel = parent.Raised_By_Channel__c;
        parent.Raised_By_Channel__c = dto.raisedChannel;
        parent.Raised_By__c = dto.raisedByChannel;

        if(dto.exceptionId == null){
            
            if(dto.raisedChannel == 'Internal'){
                parent.Status__c = 'Acknowledged';
            }else{
                parent.Status__c = 'Reported';
            }
            
        }else{
            
            if(oldChannel != dto.raisedChannel){
                
                if(dto.raisedChannel == 'Internal'){
                    parent.Status__c = 'Acknowledged';
                }else{
                    parent.Status__c = 'Reported';
                }
                
            }else{
                
                parent.Status__c = dto.currentStatus;
                
            }
            
        }
        parent.Recovered_Reason__c = dto.recoveredReason;

        upsert parent;

        if(isNewException){

            Shipment__c shipmentToUpdate = [SELECT Id, Shipment_Lost__c FROM Shipment__c WHERE Id = :dto.shipmentId];

            if(!shipmentToUpdate.Shipment_Lost__c){
                shipmentToUpdate.Shipment_Lost__c = true;
                update shipmentToUpdate;
            }
        }
        
        List<Shipment_Exception_Bag_Detail__c> oldRows = [SELECT Id FROM Shipment_Exception_Bag_Detail__c WHERE Shipment_Exception__c = :parent.Id];
		
        if(!oldRows.isEmpty()){
            delete oldRows;
        }

        List<Shipment_Exception_Bag_Detail__c> newRows = new List<Shipment_Exception_Bag_Detail__c>();

        for(BagDTO bag : dto.bags){

            if(bag.issueType != null && bag.issueType != 'No Issue'){

                Shipment_Exception_Bag_Detail__c row = new Shipment_Exception_Bag_Detail__c();

                row.Shipment_Exception__c = parent.Id;
                row.Secure_Bag__c = bag.bagId;
                row.Expected_Seal_No__c = bag.expectedSeal;
                row.Actual_Seal_No__c = bag.actualSeal;
                row.Issue_Type__c = bag.issueType;
                row.Bag_Remarks__c = bag.remarks;
				
                newRows.add(row);
            }
        }

        if(!newRows.isEmpty()){
            insert newRows;
        }

        return parent.Id;
		
    }

    @AuraEnabled(cacheable=true)
    public static List<Shipment_Exception__c> getShipmentExceptions(){
        
        return [SELECT Id, Name, Shipping_Note_Number__c, Status__c, Raised_By_Channel__c, Detected_Stage__c, LastModifiedDate,
                Shipment__r.Customer__r.Name FROM Shipment_Exception__c WHERE Status__c != 'Closed'  ORDER BY LastModifiedDate DESC LIMIT 200];
        
    }


    public class ShipmentWrapper {
        @AuraEnabled public Shipment__c shipment;
		@AuraEnabled public List<Secure_Bag__c> bags;
        @AuraEnabled public Shipment_Exception__c existingException;
        @AuraEnabled public List<Shipment_Exception_Bag_Detail__c> bagDetails;
    }

    public class ShipmentExceptionDTO {
        @AuraEnabled public Id exceptionId;
        @AuraEnabled public Id shipmentId;
        @AuraEnabled public String customerRemarks;
        @AuraEnabled public String internalRemarks;
        @AuraEnabled public String detectedStage;
        @AuraEnabled public String detectedLocation;
        @AuraEnabled public Datetime observationTime;
        @AuraEnabled public String raisedChannel;
        @AuraEnabled public String raisedByChannel;
        @AuraEnabled public String currentStatus;
        @AuraEnabled public String shippingNoteNumber;
        @AuraEnabled public String recoveredReason;
        @AuraEnabled public List<BagDTO> bags;
    }

    public class BagDTO {
        @AuraEnabled public Id bagId;
        @AuraEnabled public String expectedSeal;
        @AuraEnabled public String actualSeal;
        @AuraEnabled public String issueType;
        @AuraEnabled public String remarks;
    }
}
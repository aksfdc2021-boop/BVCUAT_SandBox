public with sharing class MAWBIssueController {

    // 🔹 Fetch List
    @AuraEnabled(cacheable=true)
    public static List<MAWB_Issue__c> getMAWBList() {
		
        String query = 'SELECT Id, Issue_Date__c, Port_Code__c, Port_Name__c, Flight_Number__c, Flight_Date__c, Flight_Date2__c, MAWB_Number__c, Add_Remark__c, AirLine__c, Partner__c,' +
                       'Service_Network__c, GR_Number__c, GR_Date__c, Invoice_Number__c, Shipper__c, Consignee__c, Shipper_Address__c, Consignee_Address__c, Remark__c, AIR_C_D__c, ' +
                       'Carrier_Code__c, Carrier_Partner__c, Country__c, Port_Code__r.Name, Shipper__r.Name, Consignee__r.Name FROM MAWB_Issue__c WHERE Id != null ORDER BY LastModifiedDate DESC ';

        return Database.query(query);
    }

    // 🔹 Create
    @AuraEnabled
    public static Id createMAWB(MAWB_Issue__c rec) {
        
        List<Linehaul__c> existing = [SELECT Id, MAISSUEYN__c FROM Linehaul__c WHERE MAWB_Number__c = :rec.MAWB_Number__c AND Is_International__c = : true LIMIT 1];
        List<Linehaul__c> tmpList = new List<Linehaul__c>();
            if(!existing.isEmpty()){
                Linehaul__c tmpObj = new Linehaul__c();
                for(Linehaul__c upLinehaulObj : existing){
                    tmpObj.Id = upLinehaulObj.Id;
                    tmpObj.MAISSUEYN__c = TRUE;
                    tmpList.add(tmpObj);
                    rec.Master_AWB__c = upLinehaulObj.Id;
                }
            }
        rec.Name = rec.MAWB_Number__c;
        try {
            insert rec;
                if(tmpList.size()>0){
                    update tmpList;
                }
            
            return rec.Id;
        } catch(Exception e) {
            System.debug('ERROR: ' + e.getMessage() +' On line number = '+e.getLineNumber());
            throw new AuraHandledException(e.getMessage());
        }
    }

    // 🔹 Update
    @AuraEnabled
    public static void updateMAWB(MAWB_Issue__c rec) {
        update rec;
    }
    
}
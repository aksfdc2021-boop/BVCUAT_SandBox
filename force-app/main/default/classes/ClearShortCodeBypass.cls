global without sharing class ClearShortCodeBypass {
    global static void run(){
        List<AddressBook__c> records = [
            SELECT Id, AI_short_code__c
            FROM AddressBook__c
            WHERE AI_short_code__c != null
        ];
        
        System.debug('Found: ' + records.size());
        
        for(AddressBook__c rec : records){
            rec.AI_short_code__c = null;
        }
        
        Database.SaveResult[] results = Database.update(records, false);
        
        for(Integer i = 0; i < results.size(); i++){
            if(results[i].isSuccess()){
                System.debug('SUCCESS: ' + records[i].Id);
            } else {
                for(Database.Error e : results[i].getErrors()){
                    System.debug('FAILED: ' + records[i].Id + ' | ' + e.getStatusCode() + ' | ' + e.getMessage());
                }
            }
        }
    }
}
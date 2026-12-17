public class FinalClearAddressShortCodeBatch 
implements Database.Batchable<SObject> {

    public Database.QueryLocator start(Database.BatchableContext bc){
        return Database.getQueryLocator([
            SELECT Id, AI_short_code__c 
            FROM AddressBook__c
            WHERE RecordType.DeveloperName = 'Shipping'
            AND Is_Active__c = true
        ]);
    }

    public void execute(Database.BatchableContext bc, List<AddressBook__c> scope){
        for(AddressBook__c a : scope){
            a.AI_short_code__c = null;
        }
        Database.update(scope, false);
    }

    public void finish(Database.BatchableContext bc){
        System.debug('✅ All short codes cleared. Now running PAN + Address batch...');
        Database.executeBatch(new FinalPanAddressDuplicateBatch(), 50);
    }
}
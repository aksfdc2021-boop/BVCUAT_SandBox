global class ClearAllAISCodesBatch
implements Database.Batchable<SObject> {

    global Database.QueryLocator start(Database.BatchableContext bc) {
        return Database.getQueryLocator([
            SELECT Id
            FROM AddressBook__c
            WHERE AI_short_code__c != null
        ]);
    }

    global void execute(Database.BatchableContext bc,
                        List<AddressBook__c> scope) {

        for(AddressBook__c rec : scope){
            rec.AI_short_code__c = null;
        }

        update scope;

        System.debug('Cleared in chunk: ' + scope.size());
    }

    global void finish(Database.BatchableContext bc) {
        System.debug('ALL AI CODES CLEARED SUCCESSFULLY.');
    }
}
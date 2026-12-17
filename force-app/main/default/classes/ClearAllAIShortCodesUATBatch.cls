global class ClearAllAIShortCodesUATBatch
implements Database.Batchable<SObject> {

    global Database.QueryLocator start(Database.BatchableContext bc) {

        return Database.getQueryLocator([
            SELECT Id, AI_short_code__c
            FROM AddressBook__c
            WHERE AI_short_code__c != null
        ]);
    }

    global void execute(Database.BatchableContext bc,
                        List<AddressBook__c> scope) {

        for (AddressBook__c rec : scope) {
            rec.AI_short_code__c = null;
        }

        Database.SaveResult[] results =
            Database.update(scope, false);

        System.debug('Processed chunk size: ' + scope.size());
    }

    global void finish(Database.BatchableContext bc) {

        Integer remaining = [
            SELECT COUNT()
            FROM AddressBook__c
            WHERE AI_short_code__c != null
        ];

        System.debug('====================================');
        System.debug('AI SHORT CODE CLEANUP COMPLETED');
        System.debug('Remaining records with AI code: ' + remaining);
        System.debug('====================================');
    }
}
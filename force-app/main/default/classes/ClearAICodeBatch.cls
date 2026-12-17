global class ClearAICodeBatch implements Database.Batchable<SObject> {

    global Database.QueryLocator start(Database.BatchableContext bc) {
        return Database.getQueryLocator([
            SELECT Id, AI_short_code__c
            FROM AddressBook__c
            WHERE AI_short_code__c != null
        ]);
    }

    global void execute(Database.BatchableContext bc, List<AddressBook__c> scope) {
        for (AddressBook__c a : scope) {
            a.AI_short_code__c = null;
        }
        Database.update(scope, false);
        System.debug('Cleared chunk: ' + scope.size());
    }

    global void finish(Database.BatchableContext bc) {
        Integer remaining = [
            SELECT COUNT()
            FROM AddressBook__c
            WHERE AI_short_code__c != null
        ];
        System.debug('✅ Done — Remaining with AI code: ' + remaining);
    }
}
public class BillingCleanupBatch implements Database.Batchable<SObject>{

    public Database.QueryLocator start(Database.BatchableContext bc){

        return Database.getQueryLocator([
            SELECT Id, AI_Remarks__c, AI_Shortcode__c
            FROM Account
            WHERE RecordType.DeveloperName = 'Billing'
            AND (AI_Remarks__c != NULL OR AI_Shortcode__c != NULL)
        ]);
    }

    public void execute(Database.BatchableContext bc, List<Account> scope){

        for(Account acc : scope){
            acc.AI_Remarks__c = null;
            acc.AI_Shortcode__c = null;
        }

        update scope;
    }

    public void finish(Database.BatchableContext bc){
        System.debug('Billing cleanup completed');
    }
}
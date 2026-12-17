global class CustomerDataUATBatch implements Database.Batchable<SObject>{

    global Database.QueryLocator start(Database.BatchableContext bc){

        Id shippingRT = Schema.SObjectType.Account
            .getRecordTypeInfosByDeveloperName()
            .get('Shipping')
            .getRecordTypeId();

        return Database.getQueryLocator([
            SELECT Id
            FROM Account
            WHERE RecordTypeId = :shippingRT
            AND Customer_Status__c = 'Active'
        ]);
    }

    global void execute(Database.BatchableContext bc, List<Account> scope){

        for(Account acc : scope){

            CustomerDataUATProcessor.processSingleAccount(acc.Id);

        }
    }

    global void finish(Database.BatchableContext bc){

        System.debug('FULL UAT PROCESS COMPLETED');

    }
}
global class BatchAddressDuplicate implements Database.Batchable<SObject>{

    global Database.QueryLocator start(Database.BatchableContext bc){

        return Database.getQueryLocator(
            'SELECT Id FROM Account WHERE Id IN (SELECT Customer__c FROM AddressBook__c)'
        );
    }

    global void execute(Database.BatchableContext bc, List<Account> scope){

        for(Account a : scope){
            OneCustomerAddressDuplicateProcessor.processCustomer(a.Id);
        }
    }

    global void finish(Database.BatchableContext bc){
        System.debug('Address Duplicate Batch Completed.');
    }
}
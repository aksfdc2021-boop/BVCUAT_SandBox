global class BatchPANValidationShippingAccounts 
implements Database.Batchable<SObject>{

    global Database.QueryLocator start(Database.BatchableContext bc){

        Id shippingRT = Schema.SObjectType.Account
            .getRecordTypeInfosByDeveloperName()
            .get('Shipping')
            .getRecordTypeId();

        return Database.getQueryLocator([
            SELECT Id,
                   Name,
                   Customer_Status__c,
                   PAN_Number_of_Entity__c,
                   AI_Remarks__c,
                   AI_Shortcode__c
            FROM Account
            WHERE Customer_Status__c = 'Active'
            AND RecordTypeId = :shippingRT
        ]);
    }

    global void execute(Database.BatchableContext bc, List<Account> scope){

        System.debug('Processing Shipping Accounts: ' + scope.size());

        List<Account> toProcess = new List<Account>();

        for(Account acc : scope){

            /* -------------------------------
               Ignore Inactive Customers
            -------------------------------- */
            if(acc.Customer_Status__c != 'Active'){
                continue;
            }

            /* -------------------------------
               PAN Blank Validation
            -------------------------------- */
            if(String.isBlank(acc.PAN_Number_of_Entity__c)){
                acc.AI_Remarks__c = 'BLANK-INVALID';
                acc.AI_Shortcode__c = 'BLANK-INVALID';
                toProcess.add(acc);
                continue;
            }

            toProcess.add(acc);
        }

        /* ----------------------------------
           Run Main PAN Validator
        ----------------------------------- */
        if(!toProcess.isEmpty()){
            AccountPANValidatorUAT.validatePAN(toProcess);
        }

        /* ----------------------------------
           Update Accounts
        ----------------------------------- */
        Database.SaveResult[] results = Database.update(toProcess,false);

        for(Integer i=0;i<results.size();i++){

            if(!results[i].isSuccess()){

                for(Database.Error err : results[i].getErrors()){

                    System.debug('Update Error Account: '+
                        toProcess[i].Id+' Message: '+err.getMessage());
                }
            }
        }
    }

   global void finish(Database.BatchableContext bc) {

    AsyncApexJob job = [
        SELECT Id, Status, JobItemsProcessed, TotalJobItems, NumberOfErrors
        FROM AsyncApexJob
        WHERE Id = :bc.getJobId()
    ];

    System.debug('--------------------------------');
    System.debug('PAN Validation Batch Completed');
    System.debug('Status: ' + job.Status);
    System.debug('Processed Records: ' + job.JobItemsProcessed);
    System.debug('Total Batches: ' + job.TotalJobItems);
    System.debug('Errors: ' + job.NumberOfErrors);
    System.debug('--------------------------------');

    /* START ADDRESS DUPLICATE BATCH */

    System.debug('Starting Address Duplicate Batch');

    Database.executeBatch(new BatchAddressDuplicate(),200);

}
}
global class PANValidationScheduler implements Schedulable {

    global void execute(SchedulableContext sc) {

        System.debug('PAN Validation Scheduler Started');

        Database.executeBatch(new BatchPANValidationShippingAccounts(), 200);

    }

}
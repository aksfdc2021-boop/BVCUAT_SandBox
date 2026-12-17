global class KYCPanVerificationScheduler implements Schedulable {

    global void execute(SchedulableContext sc) {

        KYCPanVerificationBatch batch = new KYCPanVerificationBatch();

        Database.executeBatch(batch,1);
    }
}
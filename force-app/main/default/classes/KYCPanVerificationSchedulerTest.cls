@isTest
public class KYCPanVerificationSchedulerTest {

    @isTest
    public static void testMethod1(){
        
        Test.startTest();

        String cronExp = '0 0 0 1 1 ? 2099';

        System.schedule( 'Test PAN Scheduler',cronExp,new KYCPanVerificationScheduler());

        Test.stopTest();
    }
}
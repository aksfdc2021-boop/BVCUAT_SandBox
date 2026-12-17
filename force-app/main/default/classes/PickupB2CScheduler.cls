public class PickupB2CScheduler implements Schedulable {

    public void execute(SchedulableContext sc) {
        try {
            pickupB2CHelper.cancelPickups();
        } catch (Exception e) {
            System.debug('Scheduler Error: ' + e.getMessage());
        }
    }
}
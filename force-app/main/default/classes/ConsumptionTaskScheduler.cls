global class ConsumptionTaskScheduler implements Schedulable {

    global void execute(SchedulableContext sc) {
        ConsumptionDashboardController.createTasksForAutomation();
    }
}
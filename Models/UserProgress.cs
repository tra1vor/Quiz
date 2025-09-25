namespace MathQuizApi.Models
{
    public class UserProgress
    {
        public int Id { get; set; }

        public int UserId { get; set; }
        public User User { get; set; }

        public int QuestionId { get; set; }
        public Question Question { get; set; }

        public bool IsCorrect { get; set; }

        public DateTime AnsweredAt { get; set; }
    }
}

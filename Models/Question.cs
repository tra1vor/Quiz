
namespace MathQuizApi.Models
{
    public class Question
    {
        public int Id { get; set; }

        public string Text { get; set; } = string.Empty;

        public int CorrectAnswer { get; set; }

        public int Points { get; set; }

        public int DifficultyLevel { get; set; }

        
        public ICollection<UserProgress> Progress { get; set; } = new List<UserProgress>();
    }
}
